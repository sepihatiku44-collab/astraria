import { defaultSettings, readSettings, type Settings } from './settings';

const STORAGE_KEY = 'astraria-settings';

export interface SettingsStore {
  get(): Settings;
  change(changes: Partial<Settings>): void;
  subscribe(listener: () => void): () => void;
}

/** Remembers the settings in this browser. They still work, for one visit, if it may not save. */
export function createSettingsStore(): SettingsStore {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = readSettings(load(), defaultSettings(reducedMotion));
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    change(changes) {
      current = { ...current, ...changes };
      save(JSON.stringify(current));
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function load(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // private mode, or storage is turned off
  }
}

function save(text: string) {
  try {
    localStorage.setItem(STORAGE_KEY, text);
  } catch {
    // Not saved. The settings stay until the page is closed.
  }
}
