import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseAccount } from './account';

const config = { url: 'https://a.example', publicKey: 'sb_publishable_1' };
const session = {
  ...{ access_token: 'token-1', refresh_token: 'refresh-1', token_type: 'bearer' },
  ...{ expires_in: 3600, user: { id: 'u1', email: 'ana@example.com' } },
};
let calls: string[];
/** Answers in the order of the list. */
const server = (...answers: [status: number, body: unknown][]) =>
  vi.fn(async (url: unknown) => {
    calls.push(String(url));
    const [status, body] = answers.shift() ?? [500, {}];
    const headers = { 'content-type': 'application/json' };
    return new Response(JSON.stringify(body), { status, headers });
  }) as unknown as typeof fetch;

beforeEach(() => {
  calls = [];
});
afterEach(() => vi.restoreAllMocks());

describe('an account', () => {
  it('has a token for the game server, which is never in an address', async () => {
    const account = createSupabaseAccount(config, server([200, session]));
    expect(await account.token()).toBeNull();
    expect(await account.signIn('ana@example.com', 'long-password')).toEqual({ ok: true });
    expect(await account.token()).toBe('token-1');
    expect(await account.who()).toBe('ana@example.com');
    expect(calls.join()).not.toMatch(/token-1|long-password/);
  });

  it('explains a wrong password in simple words', async () => {
    const no = { error_code: 'invalid_credentials', msg: 'Invalid login credentials' };
    const account = createSupabaseAccount(config, server([400, no]));
    const result = await account.signIn('ana@example.com', 'wrong');
    expect(result).toEqual({ ok: false, text: 'The email or the password is wrong.' });
  });
});
