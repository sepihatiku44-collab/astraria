import { startContent } from '@aetheria/content';
import { fromState } from '@aetheria/game-rules';
import { CLOSE, type CharacterState } from '@aetheria/shared';
import { StaleSave, type AuditKind, type CharacterStore } from '../store/store';
import { Realm, type Member, type Outbox } from './realm';

/** One browser that plays. */
interface Visit {
  accountId: string;
  characterId: string;
  member: Member;
  version: number;
  /** What was saved last, to see whether there is anything new. */
  saved: string;
  /** Saves of one hero never overtake each other. */
  saving: Promise<void>;
  /** Somebody else has saved this hero. Our copy is worth nothing any more. */
  stale: boolean;
  close(code: number): void;
}

export interface Guest {
  /** Names this browser. */
  key: string;
  accountId: string;
  characterId: string;
  send: Outbox;
  close(code: number): void;
}

/**
 * Brings heroes from the store into the realm and back. Every account has one hero there at most:
 * a second browser takes over, but only after everything from the first one is saved. That way
 * nothing can be in two places.
 */
export class Visits {
  readonly realm: Realm;
  private readonly visits = new Map<string, Visit>();
  /** What an account does happens one after the other. */
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(
    private readonly store: CharacterStore,
    seed: number,
    private readonly onProblem: (what: string, error: unknown) => void = console.error,
  ) {
    const attempt = (what: string, work: Promise<unknown>) =>
      void work.catch((error: unknown) => this.onProblem(what, error));
    this.realm = new Realm(
      startContent,
      {
        onProgress: (member, event) => {
          const visit = this.visitOf(member);
          if (!visit) return;
          void this.save(visit);
          const details = 'questId' in event ? { questId: event.questId } : {};
          const { accountId, characterId } = visit;
          if (isAudited(event.type))
            attempt('Audit', store.note(accountId, characterId, event.type, details));
        },
        onReport: (report) => attempt('Report', store.report(report)),
        onBlock: ({ accountId }, otherId, blocked) =>
          attempt('Block', store.setBlocked(accountId, otherId, blocked)),
      },
      seed,
    );
  }

  private visitOf(member: Member) {
    return [...this.visits.values()].find((visit) => visit.member === member);
  }
  private inTurn<T>(accountId: string, work: () => Promise<T>): Promise<T> {
    const next = (this.queues.get(accountId) ?? Promise.resolve()).then(work, work);
    this.queues.set(accountId, next);
    const done = () => {
      if (this.queues.get(accountId) === next) this.queues.delete(accountId);
    };
    next.then(done, done);
    return next;
  }

  member(key: string) {
    return this.visits.get(key)?.member;
  }
  isPlaying(characterId: string) {
    return this.realm.members.has(characterId);
  }

  /** Returns false when the account has no such hero. */
  enter(guest: Guest): Promise<boolean> {
    const { key, accountId, characterId, send, close } = guest;
    return this.inTurn(accountId, async () => {
      for (const [oldKey, old] of this.visits) {
        if (old.accountId !== accountId) continue;
        await this.end(oldKey, old);
        old.close(CLOSE.replaced);
      }
      const character = await this.store.load(accountId, characterId);
      if (!character) return false;
      const { name, classId, look, state, version, blocked, muted } = character;
      const { player, mapId } = fromState(
        startContent,
        { id: characterId, name, classId, look },
        state,
      );
      const member = this.realm.join({ accountId, player, mapId, blocked, muted, send });
      this.visits.set(key, {
        ...{ accountId, characterId, member, version, close },
        ...{ saved: textOf(state), saving: Promise.resolve(), stale: false },
      });
      return true;
    });
  }

  /** Also waits for an enter() that is not done yet. */
  leave(key: string, accountId: string): Promise<void> {
    return this.inTurn(accountId, async () => {
      const visit = this.visits.get(key);
      if (visit) await this.end(key, visit);
    });
  }

  private async end(key: string, visit: Visit) {
    // From here on nothing can change this hero, so the last save is complete
    this.realm.leave(visit.member);
    this.visits.delete(key);
    for (let tries = 0; tries < 3; tries++) {
      await this.save(visit);
      if (visit.stale || textOf(visit.member.state) === visit.saved) return;
      await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** tries));
    }
    this.onProblem('Progress lost', new Error(`Hero ${visit.characterId} could not be saved`));
  }

  private save(visit: Visit): Promise<void> {
    visit.saving = visit.saving.then(async () => {
      const { state } = visit.member;
      const text = textOf(state);
      if (visit.stale || text === visit.saved) return;
      try {
        visit.version = await this.store.save(visit.characterId, visit.version, state);
        visit.saved = text;
      } catch (error) {
        this.onProblem('Save', error); // tried again with the next save
        if (!(error instanceof StaleSave)) return;
        visit.stale = true;
        visit.close(CLOSE.replaced);
      }
    });
    return visit.saving;
  }

  async saveAll() {
    await Promise.all([...this.visits.values()].map((visit) => this.save(visit)));
  }
  /** Before the server stops. */
  async endAll() {
    await Promise.all([...this.visits].map(([key, { accountId }]) => this.leave(key, accountId)));
  }
}

const textOf = (state: CharacterState) => JSON.stringify(state);
const AUDITED = new Set<string>([
  ...(['level-up', 'quest-accepted', 'quest-completed'] satisfies AuditKind[]),
]);
const isAudited = (type: string): type is AuditKind => AUDITED.has(type);
