import type { Identity, TickMessage, ZoneMessage } from '@aetheria/game-rules';
import {
  characterSummarySchema,
  CLOSE,
  PROTOCOL_VERSION,
  RECONNECT_SECONDS,
  ROOM_NAME,
  type Appearance,
  type CharacterSummary,
  type ChatLine,
  type NoticeCode,
} from '@aetheria/shared';
import { Client, type Room, type SeatReservation } from '@colyseus/sdk';
import { z } from 'zod';
import { OnlineGame, type Send } from './online-game';

const LONGEST_MS = 10_000;

/** What can go wrong, in words for the player. */
const PROBLEMS = {
  'signed-out': 'Please sign in again.',
  'too-many': 'That was a lot at once. Wait a moment.',
  'bad-request': 'That did not work. Try again.',
  'bad-name': 'This name is not allowed. Choose another one.',
  'bad-look': 'That did not work. Try again.',
  'bad-class': 'That did not work. Try again.',
  'name-taken': 'Somebody already has this name.',
  full: 'You have no room for another character.',
  playing: 'This character is in the world right now.',
  'no-character': 'This character is not there any more.',
  'old-version': 'There is a new version of the game. Load the page again.',
  'realm-full': 'The realm is full at the moment. Try again in a few minutes.',
  unavailable: 'The server does not answer. Try again in a moment.',
} as const;
export type ProblemCode = keyof typeof PROBLEMS;
const isProblem = (code: unknown): code is ProblemCode =>
  typeof code === 'string' && code in PROBLEMS;

export class ServerProblem extends Error {
  constructor(readonly code: ProblemCode) {
    super(PROBLEMS[code]);
  }
}
/** Words for anything that was thrown. */
export const problemText = (error: unknown) =>
  error instanceof ServerProblem ? error.message : PROBLEMS.unavailable;

export type VisitState = 'online' | 'reconnecting';
export type EndReason = 'left' | 'lost' | 'replaced';

export interface VisitListener {
  chat(line: ChatLine): void;
  notice(code: NoticeCode): void;
  state(state: VisitState): void;
  end(reason: EndReason): void;
}
/** A hero in the world of the server. */
export interface Visit {
  readonly game: OnlineGame;
  readonly send: Send;
  leave(): Promise<void>;
}

const listSchema = z.object({ characters: z.array(characterSummarySchema) });
const madeSchema = z.object({ character: characterSummarySchema });

/** Everything that the page asks the game server for. token() gives a fresh proof of who is asking. */
export class GameServer {
  private readonly http: string;

  constructor(
    url: string,
    private readonly token: () => Promise<string | null>,
  ) {
    this.http = url.replace(/^ws/, 'http').replace(/\/+$/, '');
  }

  private async ask<T>(schema: z.ZodType<T>, path: string, init: RequestInit = {}): Promise<T> {
    const token = await this.token();
    if (!token) throw new ServerProblem('signed-out');
    let response: Response;
    let body: unknown;
    try {
      response = await fetch(this.http + path, {
        ...init,
        signal: AbortSignal.timeout(LONGEST_MS),
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      });
      body = await response.json();
    } catch {
      throw new ServerProblem('unavailable');
    }
    if (response.ok) return schema.parse(body);
    const code = z.object({ error: z.string() }).safeParse(body).data?.error;
    throw new ServerProblem(isProblem(code) ? code : 'unavailable');
  }

  async characters(): Promise<CharacterSummary[]> {
    return (await this.ask(listSchema, '/characters')).characters;
  }
  async create(name: string, classId: string, look: Appearance): Promise<CharacterSummary> {
    const body = JSON.stringify({ name, classId, look });
    return (await this.ask(madeSchema, '/characters', { method: 'POST', body })).character;
  }
  async remove(id: string): Promise<void> {
    await this.ask(z.unknown(), `/characters/${id}`, { method: 'DELETE' });
  }

  /** Resolves as soon as the world is there. */
  async enter(hero: Identity, listener: VisitListener): Promise<Visit> {
    const room = await this.join(hero.id);
    const send: Send = (type, message) => {
      // Old wishes are worth nothing after a pause
      if (!room.reconnection.isReconnecting) room.send(type, message);
    };
    const game = new OnlineGame(hero, send);
    room.reconnection.minUptime = 0;
    room.reconnection.delay = 250;
    room.reconnection.maxDelay = 3000;
    room.reconnection.maxRetries = Math.ceil(RECONNECT_SECONDS / 2);
    room.reconnection.maxEnqueuedMessages = 0;

    let ended = false;
    return new Promise((resolve, reject) => {
      room.onMessage('zone', (message: ZoneMessage) => {
        game.enter(message);
        resolve({
          ...{ game, send },
          leave: async () => {
            ended = true;
            await room.leave();
          },
        });
      });
      room.onMessage('tick', (message: TickMessage) => game.tick(message));
      room.onMessage('chat', (line: ChatLine) => listener.chat(line));
      room.onMessage('notice', (code: NoticeCode) => listener.notice(code));
      room.onDrop(() => {
        game.lost();
        listener.state('reconnecting');
      });
      room.onReconnect(() => listener.state('online'));
      room.onLeave((code) => {
        game.lost();
        reject(new ServerProblem('unavailable'));
        if (!ended) listener.end(code === CLOSE.replaced ? 'replaced' : 'lost');
        ended = true;
      });
    });
  }

  private async join(characterId: string): Promise<Room> {
    const token = await this.token();
    if (!token) throw new ServerProblem('signed-out');
    const client = new Client(this.http);
    client.http.authToken = token;
    try {
      const { data } = await client.http.post(`/matchmake/join/${ROOM_NAME}`, {
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: { protocol: PROTOCOL_VERSION, characterId } as never,
      });
      // The seat is proof enough. The token must not stand in the address of the WebSocket
      client.http.authToken = undefined;
      return await client.consumeSeatReservation(data as SeatReservation);
    } catch (error) {
      const { message } = error instanceof Error ? error : { message: '' };
      if (isProblem(message)) throw new ServerProblem(message);
      // Colyseus finds no room with a free place
      throw new ServerProblem(/no rooms found/i.test(message) ? 'realm-full' : 'unavailable');
    }
  }
}
