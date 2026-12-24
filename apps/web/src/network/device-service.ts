import { answer, type Database, type ServiceContent } from '@astraria/api/service';
import { characterSaveSchema, type CharacterSave } from '@astraria/shared';
import type { GameService } from './game-service';

export const DEVICE_KEY = 'astraria:characters';
const ME = 'this-device';

/**
 * Characters without an account. The same service as for accounts runs in the page, with the
 * storage of the browser as its database. The player can change that storage, so these characters
 * can never move into an account or play online with others.
 */
export function createDeviceService(content: ServiceContent, storage: Storage): GameService {
  // An entry that cannot be read is kept as it is: a newer version of the game may understand it
  const read = (): unknown[] => {
    try {
      const saved: unknown = JSON.parse(storage.getItem(DEVICE_KEY) ?? '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };
  const write = (entries: unknown[]) => storage.setItem(DEVICE_KEY, JSON.stringify(entries));
  const idOf = (entry: unknown) => characterSaveSchema.safeParse(entry).data?.id;
  const readable = (): CharacterSave[] =>
    read().flatMap((entry) => characterSaveSchema.safeParse(entry).data ?? []);

  const database: Database = {
    takeRequest: async () => true,
    list: async () => readable(),
    load: async (_me, id) => readable().find((save) => save.id === id) ?? null,
    create: async (_me, save, limit) => {
      const all = readable();
      if (all.length >= limit) return 'too-many';
      if (all.some(({ name }) => name.toLowerCase() === save.name.toLowerCase())) {
        return 'name-taken';
      }
      write([...read(), save]);
      return 'ok';
    },
    commit: async (_me, save, { expectedVersion }) => {
      const now = readable().find(({ id }) => id === save.id);
      if (!now) return 'not-found';
      if (now.version !== expectedVersion) return 'conflict'; // another tab was faster
      write(read().map((entry) => (idOf(entry) === save.id ? save : entry)));
      return 'ok';
    },
    remove: async (_me, id) => {
      const entries = read();
      const left = entries.filter((entry) => idOf(entry) !== id);
      if (left.length === entries.length) return false;
      write(left);
      return true;
    },
    logSecurity: async () => undefined,
  };

  return {
    place: 'device',
    waitMs: 0,
    ask: async (request) => {
      try {
        return await answer(ME, request, { database, content });
      } catch (error) {
        console.warn('Could not save on this device', error); // full, or blocked by the browser
        return { ok: false, error: 'unavailable' };
      }
    },
  };
}
