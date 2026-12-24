import type { GameReply } from '@astraria/api/service';
import type { GameError, GameRequest } from '@astraria/shared';

/** Keeps the characters. One implementation is on this device, the other one in the account. */
export interface GameService {
  readonly place: 'device' | 'account';
  /** So long may an action wait for others, so that they go in one message. */
  readonly waitMs: number;
  /** Never throws: without a connection the answer is "unavailable". */
  ask(request: GameRequest, options?: { leaving?: boolean }): Promise<GameReply>;
}

export const ERROR_TEXTS: Record<GameError, string> = {
  'signed-out': 'You were signed out. Sign in again.',
  invalid: 'The game sent something odd. Load the page again.',
  'name-taken': 'Someone already has this name.',
  'name-refused': 'This name is not allowed. Try another one.',
  'too-many': 'You already have five characters. Delete one first.',
  'not-found': 'This character does not exist any more.',
  'too-fast': 'That was too fast. Wait a moment, then try again.',
  unavailable: 'No connection to the game server. Try again in a moment.',
};
