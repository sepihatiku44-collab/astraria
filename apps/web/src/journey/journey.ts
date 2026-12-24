import { applyActions, type ProgressContent } from '@astraria/game-rules';
import {
  MAX_ACTIONS,
  progressActionSchema,
  type CharacterSave,
  type ProgressAction,
  type ProgressEvent,
} from '@astraria/shared';
import { z } from 'zod';
import type { GameService } from '../network/game-service';

/**
 * saved    everything is kept
 * waiting  something is on its way
 * offline  no connection, it will be tried again
 * lost     signed out, or the character is gone: nothing more can be kept
 */
export type SaveState = 'saved' | 'waiting' | 'offline' | 'lost';

interface Batch {
  batchId: string;
  actions: ProgressAction[];
  /** The server may have it already, so nothing may be added to it. */
  sent: boolean;
}
const outboxSchema = z.array(
  z.object({ batchId: z.uuid(), actions: z.array(progressActionSchema).min(1).max(MAX_ACTIONS) }),
);

interface Options {
  save: CharacterSave;
  service: GameService;
  content: ProgressContent;
  /** Actions that were not sent yet survive here when the page is closed. */
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  now?: () => number;
  newId?: () => string;
}

const IMPORTANT_WAIT_MS = 250;
const RETRY_MS = { first: 2000, most: 30_000 };

/**
 * One character while it plays. Everything that happens shows at once, because the page uses the
 * same rules as the server. The server decides again, and its answer always wins.
 */
export class Journey {
  /** What the server has said last. */
  private base: CharacterSave;
  /** base, and everything that is still on its way. */
  private current: CharacterSave;
  private batches: Batch[] = [];
  private sending = false;
  private closed = false;
  private retryMs = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private timerAt = Infinity;
  private state: SaveState = 'saved';
  private readonly listeners = new Set<() => void>();

  constructor(private readonly options: Options) {
    this.base = options.save;
    this.batches = this.readOutbox();
    this.current = this.predict();
    if (this.batches.length > 0) {
      this.state = 'waiting';
      this.sendIn(0);
    }
  }

  get save(): CharacterSave {
    return this.current;
  }
  get saveState(): SaveState {
    return this.state;
  }
  get place() {
    return this.options.service.place;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Something happened in the game. Returns what it was worth, or null when it counts nothing. */
  act(action: ProgressAction): ProgressEvent[] | null {
    const { events, save, refused } = this.apply(this.current, [action]);
    if (refused.length > 0) return null;
    this.current = save;
    this.add(action);
    const small = action.kind === 'defeat' || action.kind === 'use-item';
    const important = !small || events.some(({ type }) => type !== 'xp' && type !== 'item-used');
    const { waitMs } = this.options.service;
    if (this.state === 'saved') this.state = 'waiting';
    this.sendIn(important ? Math.min(waitMs, IMPORTANT_WAIT_MS) : waitMs);
    this.tell();
    return events;
  }

  /** The page may be gone in a moment. */
  leavePage() {
    const [batch] = this.batches;
    if (!batch || this.state === 'lost') return;
    // It may be on its way already. Sent twice, it still counts once. Only the first one goes: a
    // later one could overtake it. The others are in the outbox for the next visit.
    batch.sent = true;
    void this.options.service.ask(this.message(batch), { leaving: true });
  }

  /** Tries once to send what is left, then stops. The rest waits on the device for the next time. */
  async close(): Promise<void> {
    this.stopTimer();
    while (this.sending) await new Promise((resolve) => setTimeout(resolve, 20));
    this.closed = true;
    while (this.batches.length > 0 && this.state !== 'lost') {
      if (!(await this.sendFirst())) break;
    }
    this.stopTimer();
    this.listeners.clear();
  }

  private apply(save: CharacterSave, actions: readonly ProgressAction[]) {
    const { content, now = Date.now } = this.options;
    // Only the server counts how many defeats are possible. Its clock can differ from ours.
    const open = { ...save, credit: { atMs: save.credit.atMs, groups: {} } };
    return applyActions(open, actions, content, now());
  }

  private predict(): CharacterSave {
    const actions = this.batches.flatMap((batch) => batch.actions);
    return actions.length > 0 ? this.apply(this.base, actions).save : this.base;
  }

  private add(action: ProgressAction) {
    const last = this.batches.at(-1);
    if (last && !last.sent && last.actions.length < MAX_ACTIONS) last.actions.push(action);
    else {
      const { newId = () => crypto.randomUUID() } = this.options;
      this.batches.push({ batchId: newId(), actions: [action], sent: false });
    }
    this.writeOutbox();
  }

  private message({ batchId, actions }: Batch) {
    return { op: 'act' as const, characterId: this.base.id, batchId, actions };
  }

  private sendIn(ms: number) {
    if (this.closed || this.state === 'lost') return;
    const at = performance.now() + Math.max(ms, this.retryMs);
    if (at >= this.timerAt) return;
    this.stopTimer();
    this.timerAt = at;
    this.timer = setTimeout(() => {
      this.timerAt = Infinity;
      void this.sendAll();
    }, at - performance.now());
  }
  private stopTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.timerAt = Infinity;
  }

  private async sendAll() {
    while (!this.sending && this.batches.length > 0) {
      if (!(await this.sendFirst())) return;
      if (this.batches.length === 1 && this.options.service.waitMs > 0) {
        // It has just begun. Give it time to fill up.
        this.sendIn(this.options.service.waitMs);
        return;
      }
    }
  }

  /** True when the first batch is done with. */
  private async sendFirst(): Promise<boolean> {
    const [batch] = this.batches;
    if (!batch) return true;
    batch.sent = true;
    this.sending = true;
    const reply = await this.options.service.ask(this.message(batch));
    this.sending = false;
    if (reply.ok && 'character' in reply) {
      this.retryMs = 0;
      this.base = reply.character;
    } else {
      const error = reply.ok ? 'unavailable' : reply.error;
      if (error === 'unavailable' || error === 'too-fast') {
        this.state = 'offline';
        this.retryMs = Math.min(RETRY_MS.most, Math.max(RETRY_MS.first, this.retryMs * 2));
        this.sendIn(0);
        this.tell();
        return false;
      }
      if (error !== 'invalid') {
        this.state = 'lost';
        if (error === 'not-found') this.batches = [];
        this.writeOutbox();
        this.tell();
        return false;
      }
      // The server cannot read this batch and never will. Go on without it.
    }
    this.batches.shift();
    this.writeOutbox();
    this.current = this.predict();
    this.state = this.batches.length > 0 ? 'waiting' : 'saved';
    this.tell();
    return true;
  }

  private tell() {
    for (const listener of this.listeners) listener();
  }

  private get outboxKey() {
    return `astraria:outbox:${this.options.save.id}`;
  }
  private readOutbox(): Batch[] {
    if (this.place === 'device') return [];
    try {
      const saved: unknown = JSON.parse(this.options.storage.getItem(this.outboxKey) ?? '[]');
      return outboxSchema.parse(saved).map((batch) => ({ ...batch, sent: true }));
    } catch {
      return [];
    }
  }
  private writeOutbox() {
    if (this.place === 'device') return; // it is saved before the next step of the game
    try {
      if (this.batches.length === 0) this.options.storage.removeItem(this.outboxKey);
      else {
        const entries = this.batches.map(({ batchId, actions }) => ({ batchId, actions }));
        this.options.storage.setItem(this.outboxKey, JSON.stringify(entries));
      }
    } catch {
      // No room on the device: then only the connection counts
    }
  }
}
