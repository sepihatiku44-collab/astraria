import type { Point } from './geometry';

/**
 * What happened in a step, for pictures, sounds and messages. playerId = who did it, or whom it
 * happened to.
 */
export type GameEvent =
  | { type: 'attack-started'; playerId: string; skillId: string; at: Point; facing: Point }
  | { type: 'dashed'; playerId: string; at: Point; facing: Point }
  /** The moment in which an attack hits. */
  | { type: 'attack-struck'; playerId: string; skillId: string; at: Point; facing: Point }
  | {
      type: 'monster-hit';
      playerId: string;
      monsterId: number;
      skillId: string;
      damage: number;
      critical: boolean;
      /** How long it is stunned. 0 = not at all. */
      stunMs: number;
      at: Point;
    }
  /** helpers = everyone who has a share in it. */
  | { type: 'monster-defeated'; monsterId: number; helpers: string[]; at: Point }
  | { type: 'monster-alerted'; monsterId: number; at: Point }
  /** It leaps or begins to charge. */
  | { type: 'monster-struck'; monsterId: number; at: Point }
  | { type: 'monster-landed'; monsterId: number; at: Point }
  | { type: 'monster-returned'; monsterId: number; at: Point }
  /** guarded = a buff took a part of the damage. */
  | { type: 'player-hit'; playerId: string; damage: number; guarded: boolean; at: Point }
  | { type: 'buff-started'; playerId: string; buffId: string; at: Point }
  | { type: 'buff-ended'; playerId: string; buffId: string; at: Point }
  | { type: 'player-defeated'; playerId: string; at: Point }
  | { type: 'player-respawned'; playerId: string; at: Point }
  | { type: 'refused'; playerId: string; reason: 'cooldown' | 'missing' }
  | { type: 'experience'; playerId: string; amount: number; at: Point }
  | { type: 'level-up'; playerId: string; level: number; at: Point }
  /** itemId null = coins. */
  | { type: 'loot-taken'; playerId: string; itemId: string | null; count: number; at: Point }
  | { type: 'item-used'; playerId: string; itemId: string; at: Point }
  | { type: 'quest-accepted'; playerId: string; questId: string }
  | { type: 'quest-progress'; playerId: string; questId: string }
  | { type: 'quest-ready'; playerId: string; questId: string }
  | { type: 'quest-completed'; playerId: string; questId: string }
  | { type: 'portal-closed'; playerId: string; portalId: string; at: Point }
  | { type: 'map-entered'; playerId: string; mapId: string };

/** Nobody else needs to know about these. */
const PRIVATE = new Set<GameEvent['type']>([
  ...(['refused', 'experience', 'loot-taken', 'portal-closed', 'map-entered'] as const),
  ...(['quest-accepted', 'quest-progress', 'quest-ready', 'quest-completed'] as const),
]);
/** Whether this player may be told about it. */
export const concerns = (event: GameEvent, playerId: string) =>
  !PRIVATE.has(event.type) || ('playerId' in event && event.playerId === playerId);
