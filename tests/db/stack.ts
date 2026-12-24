import type { GameReply } from '@astraria/api';
import type { GameRequest } from '@astraria/shared';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

/** The addresses and keys of the local stack. They are not secret and are the same for everyone. */
const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
) as { API_URL: string; PUBLISHABLE_KEY: string };

export const url = status.API_URL;
export const key = status.PUBLISHABLE_KEY;

/** Runs SQL as the owner of the database. */
export function sql(text: string, { database = 'postgres', user = 'postgres' } = {}): string {
  return inDatabase(['psql', '-U', user, '-d', database, '-qAt', '-v', 'ON_ERROR_STOP=1'], text);
}
export function inDatabase(command: string[], input = ''): string {
  return execFileSync('docker', ['exec', '-i', 'supabase_db_astraria', ...command], {
    input,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

export const randomName = () =>
  `T${randomUUID()
    .replace(/[^a-z]/g, '')
    .padEnd(10, 'x')
    .slice(0, 10)}`;

export interface Account {
  id: string;
  token: string;
}
export async function signUp(): Promise<Account> {
  const response = await fetch(`${url}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${randomUUID()}@example.com`, password: randomUUID() }),
  });
  const { access_token: token, user } = await response.json();
  if (!token) throw new Error(`Sign up answered ${response.status}`);
  return { id: user.id, token };
}

const headers = (account: Account | null): Record<string, string> => ({
  apikey: key,
  'content-type': 'application/json',
  ...(account ? { authorization: `Bearer ${account.token}` } : {}),
});

/** The game service, as the page calls it. */
export async function game(account: Account | null, request: GameRequest | string) {
  const response = await fetch(`${url}/functions/v1/game`, {
    method: 'POST',
    headers: headers(account),
    body: typeof request === 'string' ? request : JSON.stringify(request),
  });
  return { status: response.status, body: (await response.json()) as GameReply };
}

/** The tables, as someone with the public key could call them without the page. */
export async function table(account: Account | null, path: string, method = 'GET', body?: object) {
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: { ...headers(account), prefer: 'return=representation' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}
