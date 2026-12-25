import type { Appearance, CharacterState, CharacterSummary } from '@aetheria/shared';

export interface NewCharacter {
  name: string;
  classId: string;
  look: Appearance;
  state: CharacterState;
}
/** Everything that is needed to come into the world. */
export interface SavedCharacter extends NewCharacter {
  id: string;
  version: number;
  muted: boolean;
  /** Accounts that the player does not want to hear. */
  blocked: string[];
}
export interface PlayerReport {
  byAccount: string;
  againstAccount: string;
  reason: string;
  lines: readonly string[];
}
export type AuditKind =
  'character-created' | 'character-deleted' | 'level-up' | 'quest-accepted' | 'quest-completed';

/** Somebody else has saved this character since it was loaded. The old copy must not win. */
export class StaleSave extends Error {
  constructor() {
    super('The character was saved somewhere else');
  }
}

/** Where characters are kept. Only the server has one, and every account sees only its own. */
export interface CharacterStore {
  list(accountId: string): Promise<CharacterSummary[]>;
  create(
    accountId: string,
    character: NewCharacter,
  ): Promise<CharacterSummary | 'name-taken' | 'full'>;
  /** false = this account has no such character. */
  remove(accountId: string, id: string): Promise<boolean>;
  load(accountId: string, id: string): Promise<SavedCharacter | null>;
  /** Returns the new version. Throws StaleSave when version is not the newest. */
  save(id: string, version: number, state: CharacterState): Promise<number>;
  setBlocked(accountId: string, otherId: string, blocked: boolean): Promise<void>;
  report(report: PlayerReport): Promise<void>;
  note(accountId: string, characterId: string, kind: AuditKind, details?: object): Promise<void>;
  close(): Promise<void>;
}
