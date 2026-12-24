import { AuthClient, type AuthError } from '@supabase/auth-js';
import { z } from 'zod';
import type { CloudConfig } from './cloud-config';

export type SignInResult = { ok: true } | { ok: false; text: string };
/** confirm = the player must first open the link in a mail. */
export type SignUpResult = { ok: true; confirm: boolean } | { ok: false; text: string };

/** Who is signed in on this browser. */
export interface Account {
  /** password: a real account. name: a server for development, where a name is enough. */
  readonly kind: 'password' | 'name';
  /** The mail address or the name, or null when nobody is signed in. */
  who(): Promise<string | null>;
  /** A fresh proof for the game server. */
  token(): Promise<string | null>;
  signIn(who: string, password: string): Promise<SignInResult>;
  signUp(who: string, password: string): Promise<SignUpResult>;
  signOut(): Promise<void>;
}

const NO_ANSWER = 'The server does not answer. Try again in a moment.';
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
const textFor = ({ code }: AuthError) => TEXTS[code ?? ''] ?? NO_ANSWER;

export function createSupabaseAccount({ url, publicKey }: CloudConfig, send = fetch): Account {
  const auth = new AuthClient({
    url: `${url}/auth/v1`,
    headers: { apikey: publicKey },
    storageKey: 'aetheria:account',
    flowType: 'pkce', // no tokens in the address of the page
    fetch: send,
  });
  // Also renews an old token
  const session = async () => (await auth.getSession()).data.session;
  return {
    kind: 'password',
    who: async () => (await session())?.user.email ?? null,
    token: async () => (await session())?.access_token ?? null,
    async signIn(email, password) {
      const { error } = await auth.signInWithPassword({ email, password });
      return error ? { ok: false, text: textFor(error) } : { ok: true };
    },
    async signUp(email, password) {
      const { data, error } = await auth.signUp({
        ...{ email, password },
        options: { emailRedirectTo: window.location.origin + window.location.pathname },
      });
      return error
        ? { ok: false, text: textFor(error) }
        : { ok: true, confirm: data.session === null };
    },
    signOut: async () => void (await auth.signOut({ scope: 'local' })),
  };
}

const NAME_KEY = 'aetheria:development-name';

/** For a game server on your own computer that has no Supabase. It refuses this when it has. */
export function createDevelopmentAccount(
  server: string,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = sessionStorage,
): Account {
  let token: string | null = null;
  const fetchToken = async (name: string) => {
    const response = await fetch(`${server.replace(/^ws/, 'http')}/dev/sign-in`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    ({ token } = z.object({ token: z.string() }).parse(await response.json()));
  };
  const signIn = async (name: string): Promise<SignInResult> => {
    try {
      await fetchToken(name);
      storage.setItem(NAME_KEY, name);
      return { ok: true };
    } catch {
      return { ok: false, text: NO_ANSWER };
    }
  };
  const who = async () => storage.getItem(NAME_KEY);
  return {
    kind: 'name',
    ...{ who, signIn },
    async token() {
      const name = await who();
      if (name && !token) await fetchToken(name).catch(() => undefined);
      return token;
    },
    signUp: async (name) => {
      const result = await signIn(name);
      return result.ok ? { ok: true, confirm: false } : result;
    },
    async signOut() {
      token = null;
      storage.removeItem(NAME_KEY);
    },
  };
}
