import { originalLook } from '@astraria/content';
import { blockedNames, isKnownLook, progressContent } from '@astraria/content/progress';
import type { CharacterSave } from '@astraria/shared';
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createHandler } from './http';
import { answer, MAX_CHARACTERS, type Database } from './service';
import { accountOf, createDatabase } from './supabase';

/** Keeps everything in memory. tests/db runs the same service with the real database. */
class MemoryDatabase implements Database {
  readonly rows = new Map<string, { owner: string; save: CharacterSave }>();
  readonly batches = new Set<string>();
  readonly security: string[] = [];
  requests = 0;
  beforeCommit: (() => void) | null = null;

  takeRequest = async (_account: string, limit: number) => ++this.requests <= limit;
  list = async (owner: string) =>
    [...this.rows.values()].filter((row) => row.owner === owner).map(({ save }) => save);
  load = async (owner: string, id: string) => {
    const row = this.rows.get(id);
    return row?.owner === owner ? row.save : null;
  };
  create: Database['create'] = async (owner, save, limit) => {
    const names = [...this.rows.values()].map((row) => row.save.name.toLowerCase());
    if ((await this.list(owner)).length >= limit) return 'too-many';
    if (names.includes(save.name.toLowerCase())) return 'name-taken';
    this.rows.set(save.id, { owner, save });
    return 'ok';
  };
  commit: Database['commit'] = async (owner, save, { expectedVersion, batchId }) => {
    this.beforeCommit?.();
    const now = await this.load(owner, save.id);
    if (!now) return 'not-found';
    if (this.batches.has(batchId)) return 'duplicate';
    if (now.version !== expectedVersion) return 'conflict';
    this.batches.add(batchId);
    this.rows.set(save.id, { owner, save });
    return 'ok';
  };
  remove = async (owner: string, id: string) =>
    (await this.load(owner, id)) !== null && this.rows.delete(id);
  logSecurity = async (_account: string, category: string) => void this.security.push(category);
}

const content = { ...progressContent, blockedNames, isKnownLook };
let database: MemoryDatabase;
const ask = (body: unknown, account = 'ann') =>
  answer(account, body, { database, content, now: () => 1_000 });
const create = (change: object = {}, account = 'ann') =>
  ask(
    { op: 'create', name: 'Lyra', classId: 'mage', appearance: originalLook, ...change },
    account,
  );

async function newHero() {
  const reply = await create();
  if (!reply.ok || !('character' in reply)) throw new Error('No character');
  return reply.character;
}
const drink = (characterId: string, batchId: string = randomUUID()) => ({
  op: 'act',
  characterId,
  batchId,
  actions: [{ kind: 'use-item', itemId: 'sunpetal-potion' }],
});

beforeEach(() => {
  database = new MemoryDatabase();
});

describe('the game service', () => {
  it('makes characters only from classes, colours and names that exist and are allowed', async () => {
    expect(await create({ classId: 'dragon' })).toEqual({ ok: false, error: 'invalid' });
    const look = { ...originalLook, hair: 'rainbow' };
    expect(await create({ appearance: look })).toEqual({ ok: false, error: 'invalid' });
    expect(await create({ name: 'Adm1n' })).toEqual({ ok: false, error: 'name-refused' });
    expect(await create({ level: 10 })).toEqual({ ok: false, error: 'invalid' });
    expect(database.rows.size).toBe(0);
    expect(await create()).toMatchObject({ ok: true, character: { name: 'Lyra', level: 1 } });
    expect(await create({}, 'ben')).toEqual({ ok: false, error: 'name-taken' });
  });

  it('stops at the limit of characters', async () => {
    const names = ['Aaa', 'Bbc', 'Cde', 'Def', 'Efg', 'Fgh'];
    for (const name of names.slice(0, MAX_CHARACTERS)) await create({ name });
    expect(await create({ name: 'Zed' })).toEqual({ ok: false, error: 'too-many' });
  });

  it('answers "not found" for a character of someone else, and writes it down', async () => {
    const { id } = await newHero();
    expect(await ask(drink(id), 'ben')).toEqual({ ok: false, error: 'not-found' });
    expect(await ask({ op: 'delete', characterId: id }, 'ben')).toMatchObject({ ok: false });
    expect(await ask({ op: 'list' }, 'ben')).toEqual({ ok: true, characters: [] });
    expect(database.security).toEqual(['unknown-character', 'unknown-character']);
  });

  it('repeats its work when another device saved in between', async () => {
    const { id } = await newHero();
    database.beforeCommit = () => {
      database.beforeCommit = null;
      const row = database.rows.get(id);
      if (row) row.save = { ...row.save, version: 9, xp: 7 };
    };
    expect(await ask(drink(id))).toMatchObject({ ok: true, character: { version: 10, xp: 7 } });
  });

  it('counts the same batch once', async () => {
    const { id } = await newHero();
    const request = drink(id);
    await ask(request);
    expect(await ask(request)).toMatchObject({
      ok: true,
      character: { version: 2, items: [{ quantity: 4 }, {}] },
    });
  });

  it('stops an account that asks too often', async () => {
    database.requests = 1_000;
    expect(await ask({ op: 'list' })).toEqual({ ok: false, error: 'too-fast' });
    expect(database.security).toEqual(['too-many-requests']);
  });
});

describe('the web side', () => {
  const handler = createHandler({
    allowedOrigins: ['https://game.example'],
    accountOf: async (token) => (token === 'good' ? 'ann' : null),
    answer: async (_account, body) => {
      if (body === 'break') throw new Error('Database is away');
      return { ok: true, characters: [] };
    },
  });
  const send = (init: RequestInit & { origin?: string; token?: string } = {}) =>
    handler(
      new Request('https://api.example/game', {
        method: 'POST',
        headers: {
          ...(init.origin ? { origin: init.origin } : {}),
          ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
        },
        ...init,
      }),
    );

  it('only lets the pages of the game in', async () => {
    const good = await send({ origin: 'https://game.example', token: 'good', body: '{}' });
    expect(good.status).toBe(200);
    expect(good.headers.get('access-control-allow-origin')).toBe('https://game.example');
    const bad = await send({ origin: 'https://evil.example', token: 'good', body: '{}' });
    expect(bad.status).toBe(403);
    expect(bad.headers.has('access-control-allow-origin')).toBe(false);
    expect((await send({ method: 'OPTIONS', origin: 'https://game.example' })).status).toBe(204);
    expect((await send({ method: 'GET', token: 'good' })).status).toBe(405);
  });

  it('wants a token, a small message, and never tells what went wrong inside', async () => {
    expect((await send({ body: '{}' })).status).toBe(401);
    expect((await send({ token: 'bad', body: '{}' })).status).toBe(401);
    expect((await send({ token: 'good', body: 'x'.repeat(20_000) })).status).toBe(400);
    const written = console.error;
    const lines: unknown[] = [];
    console.error = (line: unknown) => lines.push(line);
    const broken = await send({ token: 'good', body: '"break"' });
    console.error = written;
    expect(broken.status).toBe(503);
    expect(await broken.json()).toEqual({ ok: false, error: 'unavailable' });
    expect(lines).toEqual(['Database is away']);
  });
});

describe('the way to Supabase', () => {
  const reply = (status: number, body: unknown) => async () =>
    new Response(JSON.stringify(body), { status });
  const options = { url: 'https://db.example', secretKey: 'sb_secret_test' };

  it('believes only an account that the Auth server names', async () => {
    const id = randomUUID();
    expect(await accountOf('t', { ...options, fetch: reply(200, { id }) })).toBe(id);
    expect(await accountOf('t', { ...options, fetch: reply(403, {}) })).toBeNull();
    expect(await accountOf('t', { ...options, fetch: reply(200, { id: 'x' }) })).toBeNull();
    await expect(accountOf('t', { ...options, fetch: reply(502, {}) })).rejects.toThrow('502');
  });

  it('sends a new secret key only as a key, and an old one also as a token', async () => {
    const seen: Headers[] = [];
    const look: typeof fetch = async (_url, init) => {
      seen.push(new Headers(init?.headers));
      return new Response('[]');
    };
    await createDatabase({ ...options, fetch: look }).list('ann');
    await createDatabase({ ...options, secretKey: 'old-key', fetch: look }).list('ann');
    expect(seen.map((headers) => headers.get('authorization'))).toEqual([null, 'Bearer old-key']);
  });

  it('refuses an answer that does not have the shape of a character', async () => {
    const broken = createDatabase({ ...options, fetch: reply(200, [{ id: 1 }]) });
    await expect(broken.list('ann')).rejects.toThrow();
  });
});
