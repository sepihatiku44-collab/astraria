import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, SignJWT, type JWTVerifyGetKey } from 'jose';
import { z } from 'zod';

const AUDIENCE = 'authenticated';
const claimsSchema = z.object({ sub: z.uuid(), role: z.literal('authenticated') });

/** Checks who somebody is. Returns the id of their account, or null. */
export interface Tokens {
  verify(token: string | undefined): Promise<string | null>;
  /** Only without Supabase: signs anybody in by name. */
  issue?: (name: string) => Promise<string>;
}

async function accountOf(check: Promise<{ payload: unknown }>): Promise<string | null> {
  try {
    return claimsSchema.parse((await check).payload).sub;
  } catch {
    return null; // a wrong, old or foreign token
  }
}

/** Accounts of Supabase. Its public keys are fetched and kept. No secret is needed here. */
export function supabaseTokens(url: string, keys?: JWTVerifyGetKey): Tokens {
  const issuer = `${url}/auth/v1`;
  const jwks = keys ?? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  const options = { issuer, audience: AUDIENCE, algorithms: ['ES256', 'RS256', 'EdDSA'] };
  return {
    verify: async (token) => (token ? accountOf(jwtVerify(token, jwks, options)) : null),
  };
}

/** The same name is always the same account. */
export function developmentAccount(name: string) {
  const hex = createHash('sha256').update(`aetheria:${name.toLowerCase()}`).digest('hex');
  return hex.replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-4$3-8$4-$5');
}

/** For a server on your own computer: a name is enough. The key is new at every start. */
export function developmentTokens(): Tokens {
  const key = randomBytes(32);
  const issuer = 'aetheria-development';
  const options = { issuer, audience: AUDIENCE, algorithms: ['HS256'] };
  return {
    verify: async (token) => (token ? accountOf(jwtVerify(token, key, options)) : null),
    issue: (name) =>
      new SignJWT({ role: 'authenticated' })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(developmentAccount(name))
        .setIssuer(issuer)
        .setAudience(AUDIENCE)
        .setExpirationTime('12h')
        .sign(key),
  };
}
