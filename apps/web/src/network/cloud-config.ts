/** Where accounts live. Both values are public: they are in every copy of the page. */
export interface CloudConfig {
  url: string;
  publicKey: string;
}

/** null = this copy of the game was built without accounts, so characters stay on the device. */
export function readCloudConfig(env: {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}): CloudConfig | null {
  const url = env.VITE_SUPABASE_URL?.replace(/\/+$/, '');
  const publicKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return url && publicKey ? { url, publicKey } : null;
}

/** For the build: a key that can do everything must never get into the page. */
export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  try {
    const claims = JSON.parse(atob(key.split('.')[1] ?? '')) as { role?: unknown };
    return claims.role === 'service_role';
  } catch {
    return false;
  }
}
