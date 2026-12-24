import type { GameReply } from '@aetheria/api/service';
import { characterSaveSchema, GAME_ERRORS } from '@aetheria/shared';
import { AuthClient, type AuthError, type Session } from '@supabase/auth-js';
import { z } from 'zod';
import type { CloudConfig } from './cloud-config';
import type { GameService } from './game-service';

const WAIT_MS = 4000;
/** A phone without a good connection can wait for minutes. The journey tries again by itself. */
const LONGEST_MS = 12_000;

const replySchema = z.union([
  z.object({ ok: z.literal(true), characters: z.array(characterSaveSchema) }),
  z.object({
    ok: z.literal(true),
    character: characterSaveSchema,
    refused: z.array(
      z.object({
        index: z.number(),
        reason: z.enum(['too-fast', 'not-now', 'unknown', 'no-item']),
      }),
    ),
  }),
  z.object({ ok: z.literal(false), error: z.enum(GAME_ERRORS) }),
]);

export type SignUpResult = { ok: true; confirm: boolean } | { ok: false; text: string };
export type SignInResult = { ok: true } | { ok: false; text: string };

/** Who is signed in, and the game service for this account. */
export interface Account {
  readonly service: GameService;
  /** The mail address of the player, or null when nobody is signed in. */
  email(): Promise<string | null>;
  signIn(email: string, password: string): Promise<SignInResult>;
  /** confirm = the player must first open the link in a mail. */
  signUp(email: string, password: string): Promise<SignUpResult>;
  signOut(): Promise<void>;
}

const TEXTS: Record<string, string | undefined> = {
  invalid_credentials: 'The email or the password is wrong.',
  email_not_confirmed: 'Open the link in the email from us first, then sign in.',
  user_already_exists: 'This email already has an account. Sign in instead.',
  email_exists: 'This email already has an account. Sign in instead.',
  weak_password: 'This password is too easy to guess. Use a longer one.',
  email_address_invalid: 'This email address does not look right.',
  validation_failed: 'This email address does not look right.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes.',
  over_email_send_rate_limit: 'Too many emails were sent. Try again in an hour.',
  signup_disabled: 'New accounts are closed at the moment.',
};
const textFor = ({ code }: AuthError) =>
  TEXTS[code ?? ''] ?? 'No connection to the account server. Try again in a moment.';

export function createAccount({ url, publicKey }: CloudConfig, send = fetch): Account {
  const auth = new AuthClient({
    url: `${url}/auth/v1`,
    headers: { apikey: publicKey },
    storageKey: 'aetheria:account',
    flowType: 'pkce', // no tokens in the address of the page
    fetch: send,
  });
  let session: Session | null = null;
  auth.onAuthStateChange((_event, next) => {
    session = next;
  });

  const service: GameService = {
    place: 'account',
    waitMs: WAIT_MS,
    async ask(request, { leaving = false } = {}): Promise<GameReply> {
      try {
        // A page that closes has no time to wait. Otherwise this also renews an old token.
        const current = leaving ? session : (await auth.getSession()).data.session;
        if (!current) return { ok: false, error: 'signed-out' };
        const response = await send(`${url}/functions/v1/game`, {
          method: 'POST',
          keepalive: leaving,
          signal: AbortSignal.timeout(LONGEST_MS),
          headers: {
            apikey: publicKey,
            authorization: `Bearer ${current.access_token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify(request),
        });
        return replySchema.parse(await response.json());
      } catch {
        return { ok: false, error: 'unavailable' }; // offline, or the server is restarting
      }
    },
  };

  return {
    service,
    email: async () => (await auth.getSession()).data.session?.user.email ?? null,
    async signIn(email, password) {
      const { error } = await auth.signInWithPassword({ email, password });
      return error ? { ok: false, text: textFor(error) } : { ok: true };
    },
    async signUp(email, password) {
      const { data, error } = await auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + window.location.pathname },
      });
      return error
        ? { ok: false, text: textFor(error) }
        : { ok: true, confirm: data.session === null };
    },
    signOut: async () => {
      await auth.signOut({ scope: 'local' });
    },
  };
}
