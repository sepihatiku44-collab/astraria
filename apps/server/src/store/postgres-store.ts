import {
  appearanceSchema,
  characterStateSchema,
  gradeSchema,
  MAX_CHARACTERS,
  type CharacterState,
  type CharacterSummary,
  type Grade,
  type OwnedGear,
} from '@aetheria/shared';
import { isBetter } from '@aetheria/game-rules';
import pg from 'pg';
import { z } from 'zod';
import { tlsFor } from './supabase-ca';
import {
  StaleSave,
  type AuditKind,
  type CharacterStore,
  type NewCharacter,
  type PlayerReport,
} from './store';

const UNIQUE_VIOLATION = '23505';
const wornSchema = characterStateSchema.shape.worn;
/** Rows of equipment_loadouts for gear that makes stronger. The others are the looks. */
const ARMED = 'armed:';
/** Reads equipment_loadouts as { slot: gear }. */
const WORN = `coalesce((select jsonb_object_agg(slot, gear_id) from public.equipment_loadouts
  where character_id = c.id and not starts_with(slot, '${ARMED}')), '{}') as worn`;

/** character_gear has "gear.grade". One without a grade is from before there were any. */
const FIRST_GRADE: Grade = 'rare';
function ownedOf(rows: unknown): OwnedGear {
  const owned: Record<string, Grade> = {};
  for (const row of z.array(z.string()).parse(rows)) {
    const [id = '', name] = row.split('.');
    const grade = name === undefined ? FIRST_GRADE : gradeSchema.parse(name);
    if (isBetter(grade, owned[id])) owned[id] = grade;
  }
  return owned;
}

/** Characters in PostgreSQL. The tables are in database/migrations. */
export class PostgresStore implements CharacterStore {
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({
      ...{ connectionString, max: 8, connectionTimeoutMillis: 5000 },
      ...tlsFor(connectionString),
      ...{ idleTimeoutMillis: 30_000, statement_timeout: 8000 },
    });
    // A lost idle connection is replaced by the next query. Without a listener it would end the server
    this.pool.on('error', (error) => console.error('Database connection lost:', error.message));
  }

  private async together<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const result = await work(client);
      await client.query('commit');
      client.release();
      return result;
    } catch (error) {
      // When even this fails the connection is broken, and must not go back into the pool
      await client.query('rollback').then(
        () => client.release(),
        () => client.release(true),
      );
      throw error;
    }
  }

  async list(accountId: string): Promise<CharacterSummary[]> {
    const { rows } = await this.pool.query(
      `select c.id, c.name, c.class_id, c.look, c.level, c.map_id, ${WORN}
       from public.characters c where c.account_id = $1 order by c.created_at, c.id`,
      [accountId],
    );
    return rows.map(({ id, name, class_id: classId, look, level, map_id: mapId, worn }) => ({
      ...{ id, name, classId, level, mapId },
      ...{ look: appearanceSchema.parse(look), worn: wornSchema.parse(worn) },
    }));
  }

  async create(accountId: string, { name, classId, look, state }: NewCharacter) {
    try {
      return await this.together(async (client) => {
        // The row of the profile is locked: two requests at once cannot both be the last allowed one
        await client.query(
          `insert into public.profiles (id) values ($1)
           on conflict (id) do update set last_seen_at = now()`,
          [accountId],
        );
        const { rows: counted } = await client.query(
          'select count(*)::int as count from public.characters where account_id = $1',
          [accountId],
        );
        if (counted[0].count >= MAX_CHARACTERS) return 'full' as const;
        const { rows } = await client.query(
          `insert into public.characters
             (account_id, name, class_id, look, level, experience, coins, hp, map_id, x, y)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
          [accountId, name, classId, look, ...numbersOf(state)],
        );
        const id = String(rows[0].id);
        await saveParts(client, id, state);
        return {
          ...{ id, name, classId, look },
          ...{ level: state.level, mapId: state.mapId, worn: state.worn },
        };
      });
    } catch (error) {
      if (error instanceof pg.DatabaseError && error.code === UNIQUE_VIOLATION) return 'name-taken';
      throw error;
    }
  }

  async remove(accountId: string, id: string) {
    const { rowCount } = await this.pool.query(
      'delete from public.characters where id = $1 and account_id = $2',
      [id, accountId],
    );
    return rowCount === 1;
  }

  async load(accountId: string, id: string) {
    const { rows } = await this.pool.query(
      `select c.name, c.class_id, c.look, c.version, c.level, c.experience, c.coins, c.hp, c.map_id, c.x, c.y,
         ${WORN},
         coalesce((select jsonb_object_agg(substr(slot, ${ARMED.length + 1}), gear_id)
           from public.equipment_loadouts
           where character_id = c.id and starts_with(slot, '${ARMED}')), '{}') as armed,
         coalesce((select jsonb_agg(gear_id order by gear_id)
           from public.character_gear where character_id = c.id), '[]') as owned,
         coalesce((select jsonb_agg(jsonb_build_object('itemId', item_id, 'count', count) order by place)
           from public.inventory_items where character_id = c.id), '[]') as bag,
         coalesce((select jsonb_object_agg(quest_id,
             jsonb_build_object('completed', completed, 'counts', to_jsonb(counts)))
           from public.character_quests where character_id = c.id), '{}') as quests,
         coalesce((select jsonb_agg(blocked_id)
           from public.player_blocks where account_id = c.account_id), '[]') as blocked,
         coalesce(p.muted_until > now(), false) as muted
       from public.characters c join public.profiles p on p.id = c.account_id
       where c.id = $1 and c.account_id = $2`,
      [id, accountId],
    );
    const row = rows[0];
    if (!row) return null;
    const { level, experience, coins, hp, x, y, worn, armed, owned, bag, quests } = row;
    return {
      ...{ id, name: String(row.name), classId: String(row.class_id) },
      look: appearanceSchema.parse(row.look),
      ...{ version: Number(row.version), muted: Boolean(row.muted) },
      blocked: z.array(z.uuid()).parse(row.blocked),
      state: characterStateSchema.parse({
        ...{ level, experience, coins, hp, mapId: row.map_id, x, y },
        ...{ worn, armed, owned: ownedOf(owned), bag, quests },
      }),
    };
  }

  async save(id: string, version: number, state: CharacterState) {
    return this.together(async (client) => {
      const { rowCount } = await client.query(
        `update public.characters set level = $3, experience = $4, coins = $5, hp = $6, map_id = $7,
           x = $8, y = $9, version = version + 1, updated_at = now()
         where id = $1 and version = $2`,
        [id, version, ...numbersOf(state)],
      );
      if (rowCount !== 1) throw new StaleSave();
      await saveParts(client, id, state);
      return version + 1;
    });
  }

  async setBlocked(accountId: string, otherId: string, blocked: boolean) {
    await this.pool.query(
      blocked
        ? `insert into public.player_blocks (account_id, blocked_id) values ($1, $2)
           on conflict do nothing`
        : 'delete from public.player_blocks where account_id = $1 and blocked_id = $2',
      [accountId, otherId],
    );
  }

  async report({ byAccount, againstAccount, reason, lines }: PlayerReport) {
    await this.pool.query(
      `insert into public.player_reports (reporter_id, reported_id, reason, lines)
       values ($1, $2, $3, $4)`,
      [byAccount, againstAccount, reason, lines],
    );
  }

  async note(accountId: string, characterId: string, kind: AuditKind, details: object = {}) {
    await this.pool.query(
      `insert into public.audit_events (account_id, character_id, kind, details)
       values ($1, $2, $3, $4)`,
      [accountId, characterId, kind, details],
    );
  }

  close() {
    return this.pool.end();
  }
}

const numbersOf = ({ level, experience, coins, hp, mapId, x, y }: CharacterState) => [
  ...[level, experience, coins, Math.round(hp), mapId, Math.round(x), Math.round(y)],
];

/** The lists of a character. They are short, so all of each is written again. */
async function saveParts(client: pg.PoolClient, id: string, state: CharacterState) {
  const { bag, owned, worn, armed, quests } = state;
  const replace = async (table: string, columns: string, types: string, rows: object[]) => {
    await client.query(`delete from public.${table} where character_id = $1`, [id]);
    if (rows.length === 0) return;
    await client.query(
      `insert into public.${table} (character_id, ${columns})
       select $1, ${columns} from jsonb_to_recordset($2::jsonb) as t(${types})`,
      [id, JSON.stringify(rows)],
    );
  };
  await replace(
    ...(['inventory_items', 'item_id, count, place'] as const),
    'item_id text, count integer, place smallint',
    bag.map(({ itemId, count }, place) => ({ item_id: itemId, count, place })),
  );
  // Nobody loses what they have earned, and the day stays
  await client.query(
    `insert into public.character_gear (character_id, gear_id)
     select $1, unnest($2::text[]) on conflict do nothing`,
    [id, Object.entries(owned).map(([gearId, grade]) => `${gearId}.${grade}`)],
  );
  await replace(
    ...(['equipment_loadouts', 'slot, gear_id', 'slot text, gear_id text'] as const),
    [
      ...Object.entries(worn),
      ...Object.entries(armed).map(([slot, gearId]) => [ARMED + slot, gearId]),
    ].map(([slot, gearId]) => ({ slot, gear_id: gearId })),
  );
  await replace(
    ...(['character_quests', 'quest_id, completed, counts'] as const),
    'quest_id text, completed boolean, counts integer[]',
    Object.entries(quests).map(([questId, quest]) => ({ quest_id: questId, ...quest })),
  );
}
