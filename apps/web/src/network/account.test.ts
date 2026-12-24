import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAccount } from './account';

const config = { url: 'https://a.example', publicKey: 'sb_publishable_1' };
const session = {
  access_token: 'token-1',
  refresh_token: 'refresh-1',
  token_type: 'bearer',
  expires_in: 3600,
  user: { id: 'u1', email: 'ana@example.com' },
};
type Call = { url: string; init: RequestInit };
let calls: Call[];
/** Answers in the order of the list. */
function server(...answers: [status: number, body: unknown][]) {
  return vi.fn(async (url: unknown, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const [status, body] = answers.shift() ?? [500, {}];
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  calls = [];
});
afterEach(() => vi.restoreAllMocks());

describe('an account', () => {
  it('sends the token of the player to the game service, and never in the address', async () => {
    const account = createAccount(
      config,
      server([200, session], [200, { ok: true, characters: [] }]),
    );
    expect(await account.signIn('ana@example.com', 'long-password')).toEqual({ ok: true });
    expect(await account.service.ask({ op: 'list' })).toEqual({ ok: true, characters: [] });
    const last = calls.at(-1);
    expect(last?.url).toBe('https://a.example/functions/v1/game');
    expect(new Headers(last?.init.headers).get('authorization')).toBe('Bearer token-1');
  });

  it('asks nothing while nobody is signed in', async () => {
    const account = createAccount(config, server());
    expect(await account.email()).toBeNull();
    expect(await account.service.ask({ op: 'list' })).toEqual({ ok: false, error: 'signed-out' });
    expect(calls).toEqual([]);
  });

  it('explains a wrong password in simple words', async () => {
    const no = { error_code: 'invalid_credentials', msg: 'Invalid login credentials' };
    const account = createAccount(config, server([400, no]));
    expect(await account.signIn('ana@example.com', 'wrong')).toEqual({
      ok: false,
      text: 'The email or the password is wrong.',
    });
  });

  it('takes an answer that it does not understand as "no connection"', async () => {
    const strange = { ok: true, character: { level: 999 } };
    const account = createAccount(config, server([200, session], [200, strange]));
    await account.signIn('ana@example.com', 'long-password');
    expect(await account.service.ask({ op: 'list' })).toEqual({ ok: false, error: 'unavailable' });
  });
});
