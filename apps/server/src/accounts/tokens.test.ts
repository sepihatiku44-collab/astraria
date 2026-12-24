import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { developmentAccount, developmentTokens, supabaseTokens, type Tokens } from './tokens';

const URL = 'https://project.example';
const ISSUER = `${URL}/auth/v1`;
type Key = Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];

describe('a token of Supabase', () => {
  const me = randomUUID();
  let tokens: Tokens;
  let real: Key;
  let foreign: Key;
  beforeAll(async () => {
    const pair = await generateKeyPair('ES256');
    real = pair.privateKey;
    foreign = (await generateKeyPair('ES256')).privateKey;
    tokens = supabaseTokens(URL, createLocalJWKSet({ keys: [await exportJWK(pair.publicKey)] }));
  });
  const sign = (
    key: Key,
    { issuer = ISSUER, audience = 'authenticated', role = 'authenticated', ends = '1h' } = {},
  ) =>
    new SignJWT({ role })
      .setProtectedHeader({ alg: 'ES256' })
      .setSubject(me)
      .setIssuer(issuer)
      .setAudience(audience)
      .setExpirationTime(ends)
      .sign(key);

  it('says who somebody is', async () => expect(await tokens.verify(await sign(real))).toBe(me));

  it('is refused when it is old, foreign, or for something else', async () => {
    const refused = await Promise.all([
      ...[sign(foreign), sign(real, { ends: '-1m' }), sign(real, { role: 'service_role' })],
      ...[sign(real, { audience: 'other' }), sign(real, { issuer: 'https://evil.example' })],
    ]);
    const secret = new TextEncoder().encode('a-secret-that-somebody-guessed-1234');
    const guessed = new SignJWT({ role: 'authenticated' }).setProtectedHeader({ alg: 'HS256' });
    refused.push(await guessed.setSubject(me).setIssuer(ISSUER).sign(secret));
    for (const token of [...refused, undefined, '', 'a.b.c'])
      expect(await tokens.verify(token)).toBeNull();
    expect(tokens.issue).toBeUndefined();
  });
});

it('for development, a name is an account, and only for this server', async () => {
  const [one, two] = [developmentTokens(), developmentTokens()];
  const token = await one.issue?.('Aina');
  expect(await one.verify(token)).toBe(developmentAccount('AINA'));
  expect(developmentAccount('aina')).toMatch(/^[0-9a-f-]{36}$/);
  expect(await two.verify(token)).toBeNull();
});
