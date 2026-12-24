import { characterSaveSchema } from '@astraria/shared';
import { z } from 'zod';
import type { Database } from './service';

export interface SupabaseOptions {
  url: string;
  /** Can do everything. It only lives on the server. */
  secretKey: string;
  fetch?: typeof fetch;
}

/** New secret keys are no tokens, so they only go into the apikey header. Old ones need both. */
const headersFor = (key: string): Record<string, string> => ({
  apikey: key,
  'content-type': 'application/json',
  ...(key.startsWith('sb_') ? {} : { authorization: `Bearer ${key}` }),
});

/** Asks the Auth server who a token belongs to. null when it is wrong, too old or signed out. */
export async function accountOf(
  token: string,
  { url, secretKey, fetch: send = fetch }: SupabaseOptions,
): Promise<string | null> {
  const response = await send(`${url}/auth/v1/user`, {
    headers: { apikey: secretKey, authorization: `Bearer ${token}` },
  });
  if (response.status >= 500) throw new Error(`Auth answered ${response.status}`);
  if (!response.ok) return null;
  const user = z.object({ id: z.uuid() }).safeParse(await response.json());
  return user.success ? user.data.id : null;
}

/** Calls the functions of supabase/migrations. Every change is one transaction in the database. */
export function createDatabase({ url, secretKey, fetch: send = fetch }: SupabaseOptions): Database {
  async function call<T extends z.ZodType>(name: string, args: object, reply: T) {
    const response = await send(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: headersFor(secretKey),
      body: JSON.stringify(args),
    });
    if (!response.ok) {
      const { code } = (await response.json().catch(() => ({}))) as { code?: string };
      throw new Error(`${name} answered ${response.status} ${code ?? ''}`);
    }
    const text = await response.text();
    return reply.parse(text === '' ? null : JSON.parse(text)) as z.output<T>;
  }

  return {
    takeRequest: (account, limit) =>
      call('game_take_request', { p_account: account, p_limit: limit }, z.boolean()),
    list: (owner) => call('game_list_characters', { p_owner: owner }, z.array(characterSaveSchema)),
    load: (owner, character) =>
      call(
        'game_load_character',
        { p_owner: owner, p_character: character },
        characterSaveSchema.nullable(),
      ),
    create: (owner, save, limit) =>
      call(
        'game_create_character',
        { p_owner: owner, p_save: save, p_limit: limit },
        z.enum(['ok', 'name-taken', 'too-many']),
      ),
    commit: (owner, save, { expectedVersion, batchId, actions, refused }) =>
      call(
        'game_commit_character',
        {
          ...{ p_owner: owner, p_save: save, p_expected_version: expectedVersion },
          ...{ p_batch: batchId, p_actions: actions, p_refused: refused },
        },
        z.enum(['ok', 'duplicate', 'conflict', 'not-found']),
      ),
    remove: (owner, character) =>
      call('game_delete_character', { p_owner: owner, p_character: character }, z.boolean()),
    logSecurity: async (account, category, metadata) => {
      await call(
        'game_log_security',
        { p_account: account, p_category: category, p_metadata: metadata },
        z.null(),
      );
    },
  };
}
