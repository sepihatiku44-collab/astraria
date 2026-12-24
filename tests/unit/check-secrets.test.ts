import { expect, it } from 'vitest';
import { findSecrets } from '../../scripts/check-secrets.mjs';

// The fake secrets are joined here, so the check does not report this file
const fake = (...parts: string[]) => parts.join('');
const x = 'x1'.repeat(20);

it.each([
  ['a private key', fake('-----BEGIN RSA PRIV', 'ATE KEY-----')],
  ['a Supabase key', fake('sb_sec', `ret_${x}`)],
  ['a token', fake('eyJ', `${x}.eyJ${x}.${x}`)],
  ['a GitHub token', fake('gh', `p_${x}`)],
  ['a database password', fake('postgres', '://admin:hunter2@db.example/game')],
  ['a public secret', fake('VITE_SUPABASE_', 'SECRET_KEY=')],
])('finds %s without repeating it', (_name, secret) => {
  const found = findSecrets('config.ts', `ok\n${secret}`);
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('line 2');
  expect(found[0]).not.toContain(secret);
});

it('refuses environment files but allows the example', () => {
  expect(findSecrets('.env', '')).toEqual(['environment file']);
  expect(findSecrets('apps/web/.env.production', '')).toEqual(['environment file']);
  expect(findSecrets('.env.example', 'PORT=2567')).toEqual([]);
});
