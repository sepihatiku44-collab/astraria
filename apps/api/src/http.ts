import type { GameError } from '@astraria/shared';
import type { GameReply } from './service';

/** Larger than any real request: 40 actions are about 3 KB. */
const MAX_BODY = 16_384;

const STATUS: Record<GameError, number> = {
  'signed-out': 401,
  invalid: 400,
  'name-taken': 409,
  'name-refused': 422,
  'too-many': 409,
  'not-found': 404,
  'too-fast': 429,
  unavailable: 503,
};

export interface HttpOptions {
  /** Pages that may use the service. "all" is only for the stack on your own computer. */
  allowedOrigins: readonly string[] | 'all';
  accountOf(token: string): Promise<string | null>;
  answer(accountId: string, body: unknown): Promise<GameReply>;
}

/** The web side of the service: who asks, from which page, and is the message readable at all. */
export function createHandler({ allowedOrigins, accountOf, answer }: HttpOptions) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get('origin');
    const allowed = allowedOrigins === 'all' || (origin && allowedOrigins.includes(origin));
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      vary: 'origin',
      ...(origin && allowed
        ? {
            'access-control-allow-origin': origin,
            'access-control-allow-headers': 'authorization, apikey, content-type',
            'access-control-allow-methods': 'POST',
            'access-control-max-age': '86400',
          }
        : {}),
    };
    const reply = (body: GameReply) =>
      new Response(JSON.stringify(body), {
        status: body.ok ? 200 : STATUS[body.error],
        headers,
      });
    const no = (error: GameError) => reply({ ok: false, error });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (origin && !allowed) return new Response(null, { status: 403, headers });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers });
    try {
      const token = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
      const accountId = token ? await accountOf(token) : null;
      if (!accountId) return no('signed-out');
      const text = await request.text();
      if (text.length > MAX_BODY) return no('invalid');
      return reply(await answer(accountId, parse(text)));
    } catch (error) {
      // The message names a step and a status. It never has a token or a mail address in it.
      console.error(error instanceof Error ? error.message : 'Unknown error');
      return no('unavailable');
    }
  };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null; // the schema refuses it
  }
}
