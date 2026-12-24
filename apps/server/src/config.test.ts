import { describe, expect, it } from 'vitest';
import { readConfig } from './config';

describe('readConfig', () => {
  it('has safe defaults for local development', () => {
    expect(readConfig({})).toEqual({
      NODE_ENV: 'development',
      HOST: '0.0.0.0',
      PORT: 2567,
      ALLOWED_ORIGINS: ['http://localhost:5173'],
    });
  });

  it('reads a list of origins', () => {
    const { ALLOWED_ORIGINS } = readConfig({ ALLOWED_ORIGINS: 'https://a.test, https://b.test' });
    expect(ALLOWED_ORIGINS).toEqual(['https://a.test', 'https://b.test']);
  });

  it.each([
    { ALLOWED_ORIGINS: '*' },
    { ALLOWED_ORIGINS: '' },
    { ALLOWED_ORIGINS: 'https://a.test/path' },
    { PORT: 'abc' },
    { PORT: '70000' },
    { SUPABASE_URL: 'https://a.test/auth' },
    { DATABASE_URL: 'mysql://a' },
    { NODE_ENV: 'production' },
    { NODE_ENV: 'production', SUPABASE_URL: 'https://a.test' },
  ])('refuses %o', (env) => {
    expect(() => readConfig(env)).toThrow('Invalid server configuration');
  });
});
