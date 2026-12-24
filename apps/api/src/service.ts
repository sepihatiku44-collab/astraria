import {
  applyActions,
  createSave,
  isNameAllowed,
  type BlockedNames,
  type ProgressContent,
  type ProgressResult,
} from '@astraria/game-rules';
import {
  gameRequestSchema,
  type Appearance,
  type CharacterSave,
  type GameError,
  type GameRequest,
} from '@astraria/shared';

export const MAX_CHARACTERS = 5;
export const REQUESTS_PER_MINUTE = 90;
/** Other devices of the same player may save at the same moment. Then load again and repeat. */
const TRIES = 4;

/** What the service needs from the database. Every call names the account that asks. */
export interface Database {
  takeRequest(accountId: string, limit: number): Promise<boolean>;
  list(accountId: string): Promise<CharacterSave[]>;
  /** null when it does not exist or belongs to someone else. */
  load(accountId: string, characterId: string): Promise<CharacterSave | null>;
  create(
    accountId: string,
    save: CharacterSave,
    limit: number,
  ): Promise<'ok' | 'name-taken' | 'too-many'>;
  commit(
    accountId: string,
    save: CharacterSave,
    details: {
      expectedVersion: number;
      batchId: string;
      actions: GameActions;
      refused: ProgressResult['refused'];
    },
  ): Promise<'ok' | 'duplicate' | 'conflict' | 'not-found'>;
  remove(accountId: string, characterId: string): Promise<boolean>;
  logSecurity(accountId: string, category: string, metadata: object): Promise<void>;
}
type GameActions = Extract<GameRequest, { op: 'act' }>['actions'];

export interface ServiceContent extends ProgressContent {
  blockedNames: BlockedNames;
  isKnownLook(look: Appearance): boolean;
}

export type GameReply =
  | { ok: true; characters: CharacterSave[] }
  | { ok: true; character: CharacterSave; refused: ProgressResult['refused'] }
  | { ok: false; error: GameError };

const no = (error: GameError): GameReply => ({ ok: false, error });

interface Options {
  database: Database;
  content: ServiceContent;
  now?: () => number;
  newId?: () => string;
}

/**
 * Answers one request of a signed-in account. It knows nothing about HTTP. It decides everything by
 * the rules: a message can only say what happened, never what it is worth.
 */
export async function answer(
  accountId: string,
  body: unknown,
  { database, content, now = Date.now, newId = () => crypto.randomUUID() }: Options,
): Promise<GameReply> {
  if (!(await database.takeRequest(accountId, REQUESTS_PER_MINUTE))) {
    await database.logSecurity(accountId, 'too-many-requests', {});
    return no('too-fast');
  }
  const request = gameRequestSchema.safeParse(body);
  if (!request.success) {
    await database.logSecurity(accountId, 'invalid-request', {
      problems: request.error.issues
        .slice(0, 5)
        .map(({ code, path }) => `${path.join('.')} ${code}`),
    });
    return no('invalid');
  }

  switch (request.data.op) {
    case 'list':
      return { ok: true, characters: await database.list(accountId) };

    case 'create': {
      const { name, classId, appearance } = request.data;
      const known = content.classes.some(({ id }) => id === classId);
      if (!known || !content.isKnownLook(appearance)) return no('invalid');
      if (!isNameAllowed(name, content.blockedNames)) return no('name-refused');
      const character = createSave({ id: newId(), name, classId, appearance }, content, now());
      const result = await database.create(accountId, character, MAX_CHARACTERS);
      return result === 'ok' ? { ok: true, character, refused: [] } : no(result);
    }

    case 'delete': {
      const { characterId } = request.data;
      if (await database.remove(accountId, characterId)) {
        return { ok: true, characters: await database.list(accountId) };
      }
      await database.logSecurity(accountId, 'unknown-character', { characterId, op: 'delete' });
      return no('not-found');
    }

    case 'act': {
      const { characterId, batchId, actions } = request.data;
      for (let i = 0; i < TRIES; i++) {
        const before = await database.load(accountId, characterId);
        if (!before) {
          await database.logSecurity(accountId, 'unknown-character', { characterId, op: 'act' });
          return no('not-found');
        }
        const { save, refused } = applyActions(before, actions, content, now());
        const result = await database.commit(accountId, save, {
          ...{ expectedVersion: before.version, batchId, actions, refused },
        });
        if (result === 'ok') {
          const odd = refused.filter(({ reason }) => reason !== 'no-item');
          if (odd.length > 0) {
            await database.logSecurity(accountId, 'refused-actions', { characterId, refused: odd });
          }
          return { ok: true, character: save, refused };
        }
        // The answer to the first try was lost on its way. It already counted.
        if (result === 'duplicate') return { ok: true, character: before, refused: [] };
        if (result === 'not-found') return no('not-found');
      }
      return no('unavailable');
    }
  }
}
