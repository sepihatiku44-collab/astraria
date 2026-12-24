import { answer } from '@astraria/api/service';
import { originalLook, progressContent } from '@astraria/content';
import { createSave } from '@astraria/game-rules';
import type { CharacterSave, GameRequest } from '@astraria/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDeviceService, DEVICE_KEY } from '../network/device-service';
import type { GameService } from '../network/game-service';
import { Journey } from './journey';
import { createJourneyStore } from './journey-view';

const content = {
  ...progressContent,
  blockedNames: { anywhere: [], alone: [] },
  isKnownLook: () => true,
};
class MemoryStorage implements Storage {
  [name: string]: unknown;
  private readonly entries = new Map<string, string>();
  get length() {
    return this.entries.size;
  }
  key = (index: number) => [...this.entries.keys()][index] ?? null;
  clear = () => this.entries.clear();
  getItem = (key: string) => this.entries.get(key) ?? null;
  setItem = (key: string, value: string) => void this.entries.set(key, value);
  removeItem = (key: string) => void this.entries.delete(key);
}

/** The real service with one character, and a connection that can break. */
class TestServer implements GameService {
  readonly place = 'account';
  readonly waitMs = 4000;
  readonly asked: GameRequest[] = [];
  readonly batches = new Set<string>();
  mode: 'ok' | 'offline' | 'answer-lost' | 'signed-out' | 'gone' = 'ok';
  constructor(public save: CharacterSave) {}
  ask: GameService['ask'] = async (request) => {
    this.asked.push(request);
    if (this.mode === 'offline') return { ok: false, error: 'unavailable' };
    if (this.mode === 'signed-out') return { ok: false, error: 'signed-out' };
    const reply = await answer('me', request, {
      content,
      database: {
        takeRequest: async () => true,
        list: async () => [this.save],
        load: async () => (this.mode === 'gone' ? null : this.save),
        create: async () => 'ok',
        remove: async () => true,
        logSecurity: async () => undefined,
        commit: async (_me, save, { batchId }) => {
          if (this.batches.has(batchId)) return 'duplicate';
          this.batches.add(batchId);
          this.save = save;
          return 'ok';
        },
      },
    });
    return this.mode === 'answer-lost' ? { ok: false, error: 'unavailable' } : reply;
  };
}

const hero = () =>
  createSave(
    { id: crypto.randomUUID(), name: 'Lyra', classId: 'mage', appearance: originalLook },
    content,
    Date.now(),
  );
const drink = { kind: 'use-item', itemId: 'sunpetal-potion' } as const;
const talk = { kind: 'talk', npcId: 'warden-mira' } as const;
const potions = ({ items }: CharacterSave) => items[0]?.quantity;

let storage: MemoryStorage;
let server: TestServer;
const start = () => new Journey({ save: server.save, service: server, content, storage });
beforeEach(() => {
  vi.useFakeTimers();
  storage = new MemoryStorage();
  server = new TestServer(hero());
});
afterEach(() => vi.useRealTimers());

describe('a journey with an account', () => {
  it('shows an action at once and sends several together', async () => {
    const journey = start();
    journey.act(drink);
    journey.act(drink);
    expect(potions(journey.save)).toBe(3);
    expect(journey.saveState).toBe('waiting');
    expect(server.asked).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(4100);
    expect(server.asked).toMatchObject([{ op: 'act', actions: [drink, drink] }]);
    expect(potions(server.save)).toBe(3);
    expect(journey.saveState).toBe('saved');
    expect(storage.length).toBe(0);
  });

  it('sends a step of a quest quickly', async () => {
    const journey = start();
    expect(journey.act(talk)?.map(({ type }) => type)).toContain('quest-step');
    await vi.advanceTimersByTimeAsync(300);
    expect(server.save.quests[0]?.step).toBe(1);
  });

  it('does not send what the rules refuse', () => {
    const journey = start();
    expect(journey.act({ kind: 'interact', objectId: 'meadow-waystone' })).toBeNull();
    expect(journey.saveState).toBe('saved');
  });

  it('goes on without a connection, and saves everything once it is back', async () => {
    server.mode = 'offline';
    const journey = start();
    journey.act(talk);
    await vi.advanceTimersByTimeAsync(300);
    expect(journey.saveState).toBe('offline');
    journey.act(drink);
    expect(journey.save.quests[0]?.step).toBe(1);
    server.mode = 'ok';
    await vi.advanceTimersByTimeAsync(10_000);
    expect(journey.saveState).toBe('saved');
    expect(server.save.quests[0]?.step).toBe(1);
    expect(potions(server.save)).toBe(4);
  });

  it('counts nothing twice when only the answer was lost', async () => {
    server.mode = 'answer-lost';
    const journey = start();
    journey.act(drink);
    await vi.advanceTimersByTimeAsync(4100);
    server.mode = 'ok';
    journey.act(drink);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(potions(server.save)).toBe(3);
    expect(potions(journey.save)).toBe(3);
  });

  it('takes over what the server says, also when it is less', async () => {
    const journey = start();
    journey.act(drink);
    server.save = { ...server.save, level: 3, items: [], version: 8 };
    await vi.advanceTimersByTimeAsync(4100);
    expect(journey.save).toMatchObject({ level: 3, items: [] });
  });

  it('sends what was left when the page was closed too early', async () => {
    server.mode = 'offline';
    const journey = start();
    journey.act(drink);
    journey.leavePage();
    journey.act(drink);
    server.mode = 'ok';
    const next = start(); // the page was opened again
    expect(potions(next.save)).toBe(3);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(potions(server.save)).toBe(3);
    expect(storage.length).toBe(0);
  });

  it('saves the rest before it ends', async () => {
    const journey = start();
    journey.act(drink);
    await journey.close();
    expect(potions(server.save)).toBe(4);
  });

  it('says so when nothing can be saved any more', async () => {
    server.mode = 'signed-out';
    const journey = start();
    journey.act(drink);
    await vi.advanceTimersByTimeAsync(4100);
    expect(journey.saveState).toBe('lost');
    expect(storage.length).toBe(1); // for the time after the next sign in
    server.mode = 'gone';
    const other = start();
    await vi.advanceTimersByTimeAsync(300);
    expect(other.saveState).toBe('lost');
    expect(storage.length).toBe(0);
  });

  it('gives the page the same view until something changes', () => {
    const journey = start();
    const store = createJourneyStore(journey, content);
    const before = store.getSnapshot();
    expect(store.getSnapshot()).toBe(before);
    expect(before).toMatchObject({ level: 1, xpNeeded: 60, quest: { count: null } });
    journey.act(talk);
    expect(store.getSnapshot().quest).toEqual({
      name: 'The Road to Asterhaven',
      goal: 'Defeat Mosslings',
      count: '0 / 5',
    });
  });
});

describe('characters on this device', () => {
  const request = {
    op: 'create',
    name: 'Lyra',
    classId: 'mage',
    appearance: originalLook,
  } as const;

  it('are still there after the page was closed', async () => {
    const service = createDeviceService(content, storage);
    const made = await service.ask(request);
    if (!made.ok || !('character' in made)) throw new Error('No character');
    const journey = new Journey({ save: made.character, service, content, storage });
    journey.act(talk);
    await vi.advanceTimersByTimeAsync(10);
    expect(journey.saveState).toBe('saved');

    const later = await createDeviceService(content, storage).ask({ op: 'list' });
    expect(later).toMatchObject({
      ok: true,
      characters: [{ name: 'Lyra', quests: [{ step: 1 }] }],
    });
  });

  it('can be deleted, and have different names', async () => {
    const service = createDeviceService(content, storage);
    const made = await service.ask(request);
    expect(await service.ask({ ...request, name: 'LYRA' })).toMatchObject({ error: 'name-taken' });
    if (!made.ok || !('character' in made)) throw new Error('No character');
    const gone = await service.ask({ op: 'delete', characterId: made.character.id });
    expect(gone).toEqual({ ok: true, characters: [] });
  });

  it('do not lose an entry that this version cannot read', async () => {
    storage.setItem(DEVICE_KEY, JSON.stringify([{ from: 'the future' }]));
    const service = createDeviceService(content, storage);
    await service.ask(request);
    expect(await service.ask({ op: 'list' })).toMatchObject({ characters: [{ name: 'Lyra' }] });
    expect(JSON.parse(storage.getItem(DEVICE_KEY) ?? '')).toHaveLength(2);
    storage.setItem(DEVICE_KEY, 'broken');
    expect(await service.ask({ op: 'list' })).toEqual({ ok: true, characters: [] });
  });

  it('say so when the browser has no room', async () => {
    const full = new MemoryStorage();
    full.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const reply = await createDeviceService(content, full).ask(request);
    expect(reply).toEqual({ ok: false, error: 'unavailable' });
    warn.mockRestore();
  });
});
