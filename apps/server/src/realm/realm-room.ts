import { Room, ServerError, type Client } from '@colyseus/core';
import { createFixedStep, STEPS_PER_SECOND } from '@aetheria/game-rules';
import {
  CLIENT_MESSAGE_TYPES,
  joinOptionsSchema,
  parseClientMessage,
  RECONNECT_SECONDS,
} from '@aetheria/shared';
import type { Tokens } from '../accounts/tokens';
import type { Visits } from './visits';

export const MAX_PLAYERS = 50;
/** After a hang of the computer the world does not run faster for long. */
const MAX_STEPS_AT_ONCE = 15;
const SAVE_EVERY_MS = 30_000;
/** A browser sends about 20. After a short hang many can come at once. */
const MAX_MESSAGES_PER_SECOND = 120;

interface Visitor {
  accountId: string;
  characterId: string;
}

/** Connects the realm to WebSockets. Everything about the game itself is in realm.ts. */
export function createRealmRoom(tokens: Tokens, visits: Visits, pace: Pace) {
  return class RealmRoom extends Room {
    override maxClients = MAX_PLAYERS;
    override autoDispose = false;
    override patchRate = null;
    override maxMessagesPerSecond = MAX_MESSAGES_PER_SECOND;
    private timer: NodeJS.Timeout | undefined;

    /** Runs before there is a connection, so strangers never get one. */
    static override async onAuth(token: string, options: unknown): Promise<Visitor> {
      const accountId = await tokens.verify(token);
      if (!accountId) throw new ServerError(401, 'signed-out');
      const { success, data } = joinOptionsSchema.safeParse(options);
      if (!success) throw new ServerError(400, 'old-version');
      return { accountId, characterId: data.characterId };
    }

    override onCreate() {
      for (const type of CLIENT_MESSAGE_TYPES) {
        this.onMessage(type, (client, raw: unknown) => {
          const member = visits.member(client.sessionId);
          const message = parseClientMessage(type, raw);
          // Whoever sends something else is not our game, but may just be an old one
          if (member && message) visits.realm.receive(member, type, message);
        });
      }
      this.onMessage('*', () => undefined);
      this.startClock();
      this.clock.setInterval(() => void visits.saveAll(), SAVE_EVERY_MS);
    }

    /**
     * Not setFixedTimestep(): without a patchRate the room also moves its clock on by itself, and
     * the world would lose that time.
     */
    private startClock() {
      const fixed = createFixedStep(STEPS_PER_SECOND, MAX_STEPS_AT_ONCE);
      let last = performance.now();
      const advance = () => {
        const now = performance.now();
        fixed.advance(now - last, () => visits.realm.step());
        last = now;
        pace.note(performance.now() - now);
      };
      this.timer = setInterval(() => {
        try {
          this.batchMessages(advance);
        } catch (error) {
          console.error('Step failed:', error); // one bad step must not end the world for everybody
        }
      }, 1000 / STEPS_PER_SECOND);
    }

    override async onJoin(client: Client, _options: unknown, auth: Visitor) {
      const { sessionId } = client;
      const current = () => this.clients.getById(sessionId);
      const entered = await visits.enter({
        ...{ key: sessionId, ...auth },
        send: (type, message) => current()?.send(type, message),
        close: (code) => current()?.leave(code),
      });
      if (!entered) throw new ServerError(404, 'no-character');
    }

    override async onDrop(client: Client) {
      const member = visits.member(client.sessionId);
      if (!member) return; // another browser has taken over
      visits.realm.setConnected(member, false);
      // They stay in the world: running away by pulling the plug must not help
      await this.allowReconnection(client, RECONNECT_SECONDS).catch(() => undefined);
    }

    override onReconnect(client: Client) {
      const member = visits.member(client.sessionId);
      if (!member) throw new ServerError(410, 'too-late');
      visits.realm.setConnected(member, true);
    }

    override onLeave(client: Client) {
      return visits.leave(client.sessionId, (client.auth as Visitor).accountId);
    }
    override onDispose() {
      clearInterval(this.timer);
      return visits.endAll();
    }
  };
}

/** How long the steps of the world take. */
export class Pace {
  private times: number[] = [];
  note(ms: number) {
    this.times.push(ms);
    if (this.times.length > 600) this.times.shift();
  }
  get report() {
    const sorted = [...this.times].sort((a, b) => a - b);
    const at = (share: number) =>
      Number((sorted[Math.floor(sorted.length * share)] ?? 0).toFixed(2));
    return { stepMs: at(0.5), slowStepMs: at(0.99) };
  }
}
