import { items, originalLook } from '@astraria/content';
import { characterSaveSchema, type CharacterSave, type ProgressAction } from '@astraria/shared';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { game, inDatabase, randomName, signUp, sql, table, type Account } from './stack';

const look = originalLook;
const create = (account: Account | null, name = randomName()) =>
  game(account, { op: 'create', name, classId: 'archer', appearance: look });
const act = (
  account: Account | null,
  characterId: string,
  actions: ProgressAction[],
  batchId: string = randomUUID(),
) => game(account, { op: 'act', characterId, batchId, actions });

async function newCharacter(account: Account): Promise<CharacterSave> {
  const { body } = await create(account);
  if (!body.ok || !('character' in body)) throw new Error('No character');
  return body.character;
}
async function saved(account: Account, id: string): Promise<CharacterSave | undefined> {
  const { body } = await game(account, { op: 'list' });
  if (!body.ok || !('characters' in body)) throw new Error('No list');
  return body.characters.find((character) => character.id === id);
}

let ann: Account;
let ben: Account;
let annsHero: CharacterSave;
beforeAll(async () => {
  [ann, ben] = await Promise.all([signUp(), signUp()]);
  annsHero = await newCharacter(ann);
});

describe('a character of an account', () => {
  it('begins at level 1 with starter items and the first quest, and is still there later', async () => {
    const hero = characterSaveSchema.parse(await saved(ann, annsHero.id));
    expect(hero).toEqual(annsHero);
    expect(hero).toMatchObject({ level: 1, xp: 0, classId: 'archer', appearance: look });
    expect(hero.items.map(({ itemId, quantity }) => [itemId, quantity])).toEqual([
      ['sunpetal-potion', 5],
      ['moondew-potion', 3],
    ]);
    expect(hero.quests).toMatchObject([{ status: 'active', step: 0 }]);
  });

  it('keeps what the server decides about each action', async () => {
    const hero = await newCharacter(ann);
    const { body } = await act(ann, hero.id, [
      { kind: 'talk', npcId: 'warden-mira' },
      { kind: 'use-item', itemId: 'moondew-potion' },
      { kind: 'interact', objectId: 'meadow-waystone' },
    ]);
    expect(body).toMatchObject({ ok: true, refused: [{ index: 2, reason: 'not-now' }] });
    const after = await saved(ann, hero.id);
    expect(after).toMatchObject({ version: 2, quests: [{ step: 1 }] });
    expect(after?.items.find(({ itemId }) => itemId === 'moondew-potion')?.quantity).toBe(2);
    expect(sql(`select category from security_events where account_id = '${ann.id}'`)).toContain(
      'refused-actions',
    );
  });

  it('counts a batch once, also when it is sent again', async () => {
    const hero = await newCharacter(ann);
    const batch = randomUUID();
    const drink: ProgressAction[] = [{ kind: 'use-item', itemId: 'sunpetal-potion' }];
    await act(ann, hero.id, drink, batch);
    const again = await act(ann, hero.id, drink, batch);
    expect(again.body).toMatchObject({ ok: true, character: { version: 2 } });
    expect((await saved(ann, hero.id))?.items[0]?.quantity).toBe(4);
  });

  it('loses nothing when two devices save at the same moment', async () => {
    const hero = await newCharacter(ben);
    const replies = await Promise.all(
      [1, 2, 3].map(() => act(ben, hero.id, [{ kind: 'use-item', itemId: 'sunpetal-potion' }])),
    );
    expect(replies.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await saved(ben, hero.id)).toMatchObject({ version: 4, items: [{ quantity: 2 }, {}] });
  });

  it('does not believe more defeats than the map has enemies', async () => {
    const hero = await newCharacter(ben);
    const many = Array.from(
      { length: 40 },
      () => ({ kind: 'defeat', groupId: 'orchard' }) as const,
    );
    const { body } = await act(ben, hero.id, many);
    expect(body.ok && 'refused' in body && body.refused.length).toBeGreaterThan(20);
  });
});

describe('another account', () => {
  it('cannot see, change or delete the character through the game service', async () => {
    expect(await saved(ben, annsHero.id)).toBeUndefined();
    const stolen = await act(ben, annsHero.id, [{ kind: 'use-item', itemId: 'sunpetal-potion' }]);
    expect(stolen).toMatchObject({ status: 404, body: { ok: false, error: 'not-found' } });
    const deleted = await game(ben, { op: 'delete', characterId: annsHero.id });
    expect(deleted).toMatchObject({ status: 404, body: { error: 'not-found' } });
    expect(await saved(ann, annsHero.id)).toEqual(annsHero);
    expect(sql(`select category from security_events where account_id = '${ben.id}'`)).toContain(
      'unknown-character',
    );
  });

  it('sees no row of it in any table', async () => {
    const parts = ['character_skills', 'inventory_items', 'quest_progress'];
    for (const path of [
      `characters?id=eq.${annsHero.id}`,
      `profiles?id=eq.${ann.id}`,
      ...parts.map((name) => `${name}?character_id=eq.${annsHero.id}`),
    ]) {
      expect(await table(ben, path), path).toEqual({ status: 200, body: [] });
    }
    expect((await table(ann, `characters?id=eq.${annsHero.id}`)).body).toHaveLength(1);
    expect((await table(ann, `inventory_items?character_id=eq.${annsHero.id}`)).body).toHaveLength(
      2,
    );
  });
});

describe('a player who goes around the page', () => {
  it('cannot write to any table, not even to the own character', async () => {
    const rich = { quantity: 9999 };
    const tries: [string, string, object][] = [
      ['characters', 'POST', { id: randomUUID(), owner_id: ann.id, name: 'Cheater' }],
      [`characters?id=eq.${annsHero.id}`, 'PATCH', { level: 10 }],
      [`characters?id=eq.${annsHero.id}`, 'DELETE', {}],
      [`inventory_items?character_id=eq.${annsHero.id}`, 'PATCH', rich],
      ['character_skills', 'POST', { character_id: annsHero.id, skill_id: 'spirit-falcon' }],
      [`quest_progress?character_id=eq.${annsHero.id}`, 'PATCH', { status: 'done' }],
      ['item_definitions', 'POST', { id: 'gold', version: 1, category: 'consumable' }],
      ['profiles', 'POST', { id: ann.id }],
    ];
    for (const [path, method, body] of tries) {
      for (const account of [ann, null]) {
        const { status } = await table(account, path, method, body);
        expect([401, 403], `${method} ${path}`).toContain(status);
      }
    }
    expect(await saved(ann, annsHero.id)).toEqual(annsHero);
  });

  it('cannot call the functions of the database or read its logs', async () => {
    const calls: [string, object][] = [
      ['game_list_characters', { p_owner: ann.id }],
      ['game_load_character', { p_owner: ann.id, p_character: annsHero.id }],
      ['game_delete_character', { p_owner: ann.id, p_character: annsHero.id }],
      ['game_create_character', { p_owner: ann.id, p_save: {}, p_limit: 99 }],
      ['game_write_parts', { p_save: { id: annsHero.id } }],
      ['game_take_request', { p_account: ann.id, p_limit: 1 }],
    ];
    for (const [name, body] of calls) {
      for (const account of [ann, null]) {
        const { status } = await table(account, `rpc/${name}`, 'POST', body);
        expect([401, 403], name).toContain(status);
      }
    }
    for (const name of ['progress_log', 'security_events', 'request_counts']) {
      expect((await table(ann, name)).status, name).toBe(403);
    }
    expect((await table(null, 'characters')).status).toBe(401);
  });

  it('is refused without a real token', async () => {
    const forged = `${ann.token.slice(0, -8)}AAAAAAAA`;
    for (const account of [null, { id: ann.id, token: forged }, { id: ann.id, token: 'x' }]) {
      const reply = await game(account, { op: 'list' });
      expect(reply).toEqual({ status: 401, body: { ok: false, error: 'signed-out' } });
    }
  });

  it('gets an answer to nonsense, and no more than 90 answers in a minute', async () => {
    const account = await signUp();
    for (const text of ['', '{', '[]', '{"op":"give-gold"}', 'x'.repeat(20_000)]) {
      expect((await game(account, text)).body).toEqual({ ok: false, error: 'invalid' });
    }
    sql(`update request_counts set count = 90 where account_id = '${account.id}'`);
    const refused = await game(account, { op: 'list' });
    expect(refused).toMatchObject({ status: 429, body: { error: 'too-fast' } });
    sql(`update request_counts set window_start = now() - interval '2 minutes'
         where account_id = '${account.id}'`);
    expect((await game(account, { op: 'list' })).status).toBe(200);
  });
});

describe('names and limits', () => {
  it('gives each name once, whatever the size of its letters', async () => {
    const name = randomName();
    const results = await Promise.all([create(ann, name), create(ben, name.toUpperCase())]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await create(ann, 'x')).body).toMatchObject({ error: 'invalid' });
    expect((await create(ann, 'Moderator')).body).toMatchObject({ error: 'name-refused' });
  });

  it('allows five characters, also when six are asked for at once', async () => {
    const account = await signUp();
    const results = await Promise.all(Array.from({ length: 6 }, () => create(account)));
    expect(results.filter(({ status }) => status === 200)).toHaveLength(5);
    expect(results.find(({ status }) => status === 409)?.body).toMatchObject({ error: 'too-many' });
    const hero = results.map(({ body }) => body).find((body) => body.ok && 'character' in body);
    if (!hero?.ok || !('character' in hero)) throw new Error('No character');
    const left = await game(account, { op: 'delete', characterId: hero.character.id });
    expect(left.body.ok && 'characters' in left.body && left.body.characters).toHaveLength(4);
    expect((await create(account)).status).toBe(200);
  });

  it('removes everything when the account is deleted', async () => {
    const account = await signUp();
    const hero = await newCharacter(account);
    await act(account, hero.id, [{ kind: 'talk', npcId: 'warden-mira' }]);
    sql(`delete from auth.users where id = '${account.id}'`);
    const rows = ['inventory_items', 'quest_progress', 'progress_log'].map((name) =>
      sql(`select count(*) from ${name} where character_id = '${hero.id}'`),
    );
    expect(rows).toEqual(['0', '0', '0']);
    expect(sql(`select count(*) from characters where id = '${hero.id}'`)).toBe('0');
    expect(sql(`select count(*) from profiles where id = '${account.id}'`)).toBe('0');
  });
});

describe('the database', () => {
  it('has the same items as the game', () => {
    const rows = JSON.parse(sql('select json_agg(i order by id) from item_definitions i'));
    const expected = items.map(({ id, version, category, name, maxStack, restores }) => ({
      ...{ id, version, category, data_json: { name, maxStack, restores } },
    }));
    expect(rows).toEqual(expected.sort((a, b) => (a.id < b.id ? -1 : 1)));
  });

  it('protects every table with row level security', () => {
    const open = sql(`select relname from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
    expect(open).toBe('');
  });

  it('can take the migration back and apply it again', () => {
    const file = '20261224000001_characters.sql';
    const up = readFileSync(`supabase/migrations/${file}`, 'utf8');
    const down = readFileSync(`supabase/rollbacks/${file}`, 'utf8');
    const shape = `
      select string_agg(line, chr(10) order by line) from (
        select 'column ' || table_name || '.' || column_name || ' ' || data_type || is_nullable as line
          from information_schema.columns where table_schema = 'public'
        union all select 'constraint ' || conname || pg_get_constraintdef(oid) from pg_constraint
          where connamespace = 'public'::regnamespace
        union all select 'index ' || indexdef from pg_indexes where schemaname = 'public'
        union all select 'policy ' || tablename || policyname || coalesce(qual, '') from pg_policies
          where schemaname = 'public'
        union all select 'table ' || relname || coalesce(relacl::text, '') from pg_class
          where relnamespace = 'public'::regnamespace and relkind = 'r'
        union all select 'function ' || proname || prosrc || coalesce(proacl::text, '') from pg_proc
          where pronamespace = 'public'::regnamespace
      ) lines;`;
    const before = sql(shape);
    expect(before).toContain('table characters');
    // All in one transaction that is taken back, so the data of other tests stays
    const [nothing, after] = sql(
      `begin; ${down} select 'EMPTY' || count(*) from pg_class
         where relnamespace = 'public'::regnamespace; ${up} select 'AGAIN'; ${shape} rollback;`,
    )
      .replace(/^EMPTY/, '')
      .split('\nAGAIN\n');
    expect(nothing).toBe('0');
    expect(after).toBe(before);
  });

  it('can be restored from a backup', () => {
    const admin = { user: 'supabase_admin' };
    const copy = { ...admin, database: 'astraria_restore' };
    const question = `select public.game_list_characters('${ann.id}')`;
    const before = sql(question);
    try {
      sql('drop database if exists astraria_restore;', admin);
      sql('create database astraria_restore;', admin);
      const backup = inDatabase(
        'pg_dump -U supabase_admin -d postgres -n auth -n public --clean --if-exists'.split(' '),
      );
      sql(backup, copy);
      expect(sql(question, copy)).toBe(before);
      expect(before).toContain(annsHero.name);
    } finally {
      sql('drop database if exists astraria_restore;', admin);
    }
  });
});
