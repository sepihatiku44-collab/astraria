import { MAX_CHARACTERS, type CharacterState, type CharacterSummary } from '@aetheria/shared';
import { randomUUID } from 'node:crypto';
import { StaleSave, type CharacterStore, type PlayerReport, type SavedCharacter } from './store';

type Row = Omit<SavedCharacter, 'blocked' | 'muted'> & { accountId: string };
const summary = ({ id, name, classId, look, state }: Row): CharacterSummary => ({
  ...{ id, name, classId, look, level: state.level, mapId: state.mapId, worn: state.worn },
});

/** For development and tests: everything is gone when the server stops. */
export class MemoryStore implements CharacterStore {
  private readonly rows = new Map<string, Row>();
  private readonly blocks = new Map<string, Set<string>>();
  readonly reports: PlayerReport[] = [];
  readonly notes: { characterId: string; kind: string }[] = [];

  private of = (accountId: string) =>
    [...this.rows.values()].filter((row) => row.accountId === accountId);

  async list(accountId: string) {
    return this.of(accountId).map(summary);
  }

  async create(accountId: string, character: Parameters<CharacterStore['create']>[1]) {
    const taken = [...this.rows.values()].some(
      ({ name }) => name.toLowerCase() === character.name.toLowerCase(),
    );
    if (taken) return 'name-taken';
    if (this.of(accountId).length >= MAX_CHARACTERS) return 'full';
    const row = structuredClone({ ...character, id: randomUUID(), version: 1, accountId });
    this.rows.set(row.id, row);
    return summary(row);
  }

  async remove(accountId: string, id: string) {
    return this.rows.get(id)?.accountId === accountId && this.rows.delete(id);
  }

  async load(accountId: string, id: string) {
    const row = this.rows.get(id);
    if (row?.accountId !== accountId) return null;
    const { name, classId, look, state, version } = structuredClone(row);
    const blocked = [...(this.blocks.get(accountId) ?? [])];
    return { id, name, classId, look, state, version, blocked, muted: false };
  }

  async save(id: string, version: number, state: CharacterState) {
    const row = this.rows.get(id);
    if (row?.version !== version) throw new StaleSave();
    row.state = structuredClone(state);
    return ++row.version;
  }

  async setBlocked(accountId: string, otherId: string, blocked: boolean) {
    const list = this.blocks.get(accountId) ?? new Set();
    if (blocked) list.add(otherId);
    else list.delete(otherId);
    this.blocks.set(accountId, list);
  }

  async report(report: PlayerReport) {
    this.reports.push(report);
  }
  async note(_accountId: string, characterId: string, kind: string) {
    this.notes.push({ characterId, kind });
  }
  async close() {
    this.rows.clear();
  }
}
