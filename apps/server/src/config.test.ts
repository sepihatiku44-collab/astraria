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

  it('knows its own address at the hosting service', () => {
    const env = { RENDER_EXTERNAL_URL: 'https://a.test' };
    expect(readConfig(env).ALLOWED_ORIGINS).toEqual(['https://a.test']);
    expect(readConfig({ ...env, ALLOWED_ORIGINS: 'https://b.test' }).ALLOWED_ORIGINS).toEqual([
      'https://b.test',
    ]);
  });

  it('signs in to the database with its own role', () => {
    const shown = (user: string) => `postgresql://${user}:[YOUR-PASSWORD]@db.test:5432/postgres`;
    const url = (user: string) => {
      const env = { DATABASE_URL: shown(user), DATABASE_PASSWORD: 'a/b@c #d:12345' };
      const config = readConfig(env);
      expect(config).not.toHaveProperty('DATABASE_PASSWORD');
      return new URL(config.DATABASE_URL ?? '');
    };
    expect(url('postgres.abc').username).toBe('aetheria_server.abc');
    expect(url('postgres').username).toBe('aetheria_server');
    expect(decodeURIComponent(url('postgres').password)).toBe('a/b@c #d:12345');
    expect(url('postgres').host).toBe('db.test:5432');
  });

  it('forgives spaces around a copied value', () => {
    const env = { SUPABASE_URL: ' https://a.test\n', DATABASE_URL: ' postgres://a.test/b ' };
    expect(readConfig(env)).toMatchObject({
      ...{ SUPABASE_URL: 'https://a.test', DATABASE_URL: 'postgres://a.test/b' },
    });
  });

  it.each([
    { ALLOWED_ORIGINS: '*' },
    { ALLOWED_ORIGINS: '' },
    { ALLOWED_ORIGINS: 'https://a.test/path' },
    { PORT: 'abc' },
    { PORT: '70000' },
    { SUPABASE_URL: 'https://a.test/auth' },
    { DATABASE_URL: 'mysql://a' },
    { DATABASE_URL: 'postgres://a', DATABASE_PASSWORD: 'short' },
    { NODE_ENV: 'production' },
    { NODE_ENV: 'production', SUPABASE_URL: 'https://a.test' },
  ])('refuses %o', (env) => {
    expect(() => readConfig(env)).toThrow('Invalid server configuration');
  });
});
