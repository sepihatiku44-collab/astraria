import { describe, expect, it } from 'vitest';
import { isSecretKey, readCloudConfig } from './cloud-config';

const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;

describe('the settings for accounts', () => {
  it('are only there when both values are set', () => {
    expect(readCloudConfig({})).toBeNull();
    expect(readCloudConfig({ VITE_SUPABASE_URL: 'https://a.example' })).toBeNull();
    expect(
      readCloudConfig({
        VITE_SUPABASE_URL: 'https://a.example/',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_1',
      }),
    ).toEqual({ url: 'https://a.example', publicKey: 'sb_publishable_1' });
  });

  it('never accept a key that can do everything', () => {
    expect(isSecretKey('sb_secret_abc')).toBe(true);
    expect(isSecretKey(jwt('service_role'))).toBe(true);
    expect(isSecretKey(jwt('anon'))).toBe(false);
    expect(isSecretKey('sb_publishable_abc')).toBe(false);
    expect(isSecretKey('https://a.example')).toBe(false);
  });
});
