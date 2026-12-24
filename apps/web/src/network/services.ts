import type { ServiceContent } from '@astraria/api/service';
import { isKnownLook, progressContent } from '@astraria/content';
import type { Account } from './account';
import { readCloudConfig } from './cloud-config';
import { createDeviceService } from './device-service';

/** Works for one visit when the browser does not let the page save anything. */
class PageStorage implements Storage {
  [name: string]: unknown;
  private readonly entries = new Map<string, string>();
  get length() {
    return this.entries.size;
  }
  key(index: number) {
    return [...this.entries.keys()][index] ?? null;
  }
  clear() {
    this.entries.clear();
  }
  getItem(key: string) {
    return this.entries.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.entries.set(key, value);
  }
  removeItem(key: string) {
    this.entries.delete(key);
  }
}

function findStorage(): Storage | null {
  try {
    const probe = 'astraria:probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null; // private mode, or storage is turned off
  }
}
const found = findStorage();
export const storage: Storage = found ?? new PageStorage();
/** False: characters on this device are gone when the page closes, and the player must know. */
export const deviceKeeps = found !== null;

/** Nobody else sees a name on this device, so there is nothing to refuse. */
const content: ServiceContent = {
  ...progressContent,
  isKnownLook,
  blockedNames: { anywhere: [], alone: [] },
};
export const deviceService = createDeviceService(content, storage);

const config = readCloudConfig(import.meta.env);
export const hasAccounts = config !== null;
let account: Promise<Account> | null = null;
/** The code for accounts is only loaded by copies of the game that have them. */
export function openAccount(): Promise<Account> {
  if (!config) return Promise.reject(new Error('This copy of the game has no accounts'));
  account ??= import('./account').then(({ createAccount }) => createAccount(config));
  account.catch(() => (account = null)); // the next try may have a connection
  return account;
}
