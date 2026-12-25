import { startContent } from '@aetheria/content';
import { heroOf, newPlayer, toState } from '@aetheria/game-rules';
import { randomBytes, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MemoryStore } from './memory-store';
import { PostgresStore } from './postgres-store';
import { StaleSave, type CharacterStore, type NewCharacter } from './store';

const classId = 'scout';
const look = heroOf(startContent, classId).look;
const start = toState(
  newPlayer(startContent, { id: '', name: 'A', classId, look }),
  'larkspur-crossing',
);
const hero = (name: string): NewCharacter => ({ name, classId, look, state: start });
const later: NewCharacter['state'] = {
  ...{ ...start, level: 3, experience: 12, coins: 340, hp: 71, x: 420, y: 333 },
  worn: { ...start.worn, head: 'tide-helm' },
  armed: { ...start.armed, head: 'tide-helm' },
  owned: { ...start.owned, 'tide-blade': 'epic', 'tide-helm': 'common' },
  bag: [
    { itemId: 'puddle-pearl', count: 7 },
    { itemId: 'clover-tea', count: 2 },
  ],
  quests: { 'first-steps': { completed: true, counts: [3, 1] } },
};

/** Set by CI, or by hand: a PostgreSQL where this may make and delete databases of its own. */
const adminUrl = process.env.TEST_DATABASE_URL;

function contract(make: () => { store: CharacterStore; account: () => Promise<string> }) {
  const create = async (account: string, name: string) => {
    const made = await make().store.create(account, hero(name));
    if (typeof made === 'string') throw new Error(made);
    return made;
  };

  it('keeps everything about a hero', async () => {
    const { store, account } = make();
    const me = await account();
    const { id } = await create(me, 'Keeper');
    const first = await store.load(me, id);
    expect(first).toMatchObject({
      name: 'Keeper',
      classId,
      look,
      state: start,
      version: 1,
      blocked: [],
    });
    expect(await store.save(id, 1, later)).toBe(2);
    expect((await store.load(me, id))?.state).toEqual(later);
    expect(await store.list(me)).toEqual([
      { id, name: 'Keeper', classId, look, level: 3, mapId: later.mapId, worn: later.worn },
    ]);
    const empty = { ...later, bag: [], worn: {}, quests: {} };
    await store.save(id, 2, empty);
    expect((await store.load(me, id))?.state).toEqual(empty);
  });

  it('an old copy never wins', async () => {
    const { store, account } = make();
    const me = await account();
    const { id } = await create(me, 'Newest');
    const saves = [10, 20, 30].map((coins) => store.save(id, 1, { ...later, coins }));
    const results = await Promise.allSettled(saves);
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    for (const result of results)
      if (result.status === 'rejected') expect(result.reason).toBeInstanceOf(StaleSave);
    expect((await store.load(me, id))?.version).toBe(2);
  });

  it('three heroes for each account, also when all requests come at once', async () => {
    const { store, account } = make();
    const me = await account();
    const made = await Promise.all(
      ['Aa1', 'Bb2', 'Cc3', 'Dd4', 'Ee5'].map((name) => store.create(me, hero(name))),
    );
    expect(made.filter((result) => result === 'full')).toHaveLength(2);
    expect(await store.list(me)).toHaveLength(3);
  });

  it('a name belongs to one hero, however it is written', async () => {
    const { store, account } = make();
    await create(await account(), 'Unique');
    expect(await store.create(await account(), hero('uNIQUE'))).toBe('name-taken');
  });

  it('nobody can touch the hero of somebody else', async () => {
    const { store, account } = make();
    const [me, other] = [await account(), await account()];
    const { id } = await create(me, 'Private');
    expect(await store.load(other, id)).toBeNull();
    expect(await store.remove(other, id)).toBe(false);
    expect(await store.remove(me, id)).toBe(true);
    expect(await store.load(me, id)).toBeNull();
  });

  it('remembers who is blocked, and takes reports', async () => {
    const { store, account } = make();
    const [me, other] = [await account(), await account()];
    const { id } = await create(me, 'Quiet');
    await create(other, 'Loud');
    await store.setBlocked(me, other, true);
    await store.setBlocked(me, other, true);
    expect((await store.load(me, id))?.blocked).toEqual([other]);
    await store.report({ byAccount: me, againstAccount: other, reason: 'rude', lines: ['"; --'] });
    await store.note(me, id, 'level-up', { level: 2 });
    await store.setBlocked(me, other, false);
    expect((await store.load(me, id))?.blocked).toEqual([]);
  });
}

describe('the store in memory', () => {
  const store = new MemoryStore();
  contract(() => ({ store, account: async () => randomUUID() }));
});

describe.skipIf(!adminUrl)('the store in PostgreSQL', () => {
  const name = `aetheria_test_${randomBytes(4).toString('hex')}`;
  const urlFor = (user?: string, password = '') => {
    const url = new URL(adminUrl ?? '');
    url.pathname = `/${name}`;
    if (user) Object.assign(url, { username: user, password });
    return url.href;
  };
  let admin: pg.Client;
  let store: PostgresStore;
  const account = async () => {
    const id = randomUUID();
    await admin.query('insert into auth.users (id) values ($1)', [id]);
    return id;
  };
  const withDatabase = async (work: (client: pg.Client) => Promise<unknown>) => {
    const client = new pg.Client(adminUrl);
    await client.connect();
    await work(client).finally(() => client.end());
  };

  beforeAll(async () => {
    await withDatabase((client) => client.query(`create database ${name}`));
    admin = new pg.Client(urlFor());
    await admin.connect();
    const folder = new URL('../../../../database/', import.meta.url);
    const run = (file: string) => admin.query(readFileSync(new URL(file, folder), 'utf8'));
    await run('local-auth.sql');
    const files = readdirSync(new URL('migrations/', folder)).sort();
    for (const file of files) await run(`migrations/${file}`);
    const password = randomBytes(12).toString('hex');
    await admin.query(`alter role aetheria_server with login password '${password}'`);
    store = new PostgresStore(urlFor('aetheria_server', password));
  });
  afterAll(async () => {
    await store.close();
    await admin.end();
    await withDatabase((client) => client.query(`drop database ${name}`));
  });

  contract(() => ({ store, account }));

  it('reads heroes from before gear had strength, and keeps the best of each piece', async () => {
    const me = await account();
    const made = await store.create(me, hero('Early'));
    if (typeof made === 'string') throw new Error(made);
    await admin.query('insert into public.character_gear values ($1, $2)', [
      ...[made.id, 'clover-charm'],
    ]);
    const early = await store.load(me, made.id);
    expect(early?.state).toEqual({ ...start, owned: { 'clover-charm': 'rare' } });
    if (!early) return;
    const armed = { 'accessory-2': 'clover-charm' };
    const now = { ...early.state, armed, owned: { 'clover-charm': 'epic' as const } };
    await store.save(made.id, early.version, now);
    expect((await store.load(me, made.id))?.state).toEqual(now);
    // The looks of the list are not mixed with it
    expect((await store.list(me))[0]?.worn).toEqual(start.worn);
  });

  describe('a player who asks the database directly', () => {
    /** As the browser would, with the public key of Supabase. */
    const as = async (role: string, accountId: string, sql: string) => {
      await admin.query('begin');
      try {
        await admin.query(`select set_config('request.jwt.claim.sub', $1, true)`, [accountId]);
        await admin.query(`set local role ${role}`);
        return (await admin.query(sql)).rows;
      } finally {
        await admin.query('rollback');
      }
    };
    const TABLES = [
      ...['profiles', 'characters', 'inventory_items', 'character_gear'],
      ...['equipment_loadouts', 'character_quests', 'player_blocks'],
    ];

    it('reads only their own rows', async () => {
      const [me, other] = [await account(), await account()];
      const made = await store.create(me, { ...hero('Reader'), state: later });
      if (typeof made === 'string') throw new Error(made);
      for (const table of TABLES.filter((table) => table !== 'player_blocks')) {
        const sql = `select * from public.${table}`;
        expect((await as('authenticated', me, sql)).length, table).toBeGreaterThan(0);
        expect(await as('authenticated', other, sql), table).toEqual([]);
        await expect(as('anon', '', sql), table).rejects.toThrow('permission denied');
      }
    });

    it('can change nothing, not even their own coins', async () => {
      const me = await account();
      for (const sql of [
        'update public.characters set coins = 999999',
        `insert into public.character_gear values ('${randomUUID()}', 'tide-helm')`,
        'delete from public.player_blocks',
        'select * from public.player_reports',
        'select * from public.audit_events',
      ])
        await expect(as('authenticated', me, sql), sql).rejects.toThrow('permission denied');
    });

    it('every table is protected', async () => {
      const { rows } = await admin.query(
        `select relname from pg_class where relnamespace = 'public'::regnamespace
           and relkind = 'r' and not relrowsecurity`,
      );
      expect(rows).toEqual([]);
    });
  });
});
