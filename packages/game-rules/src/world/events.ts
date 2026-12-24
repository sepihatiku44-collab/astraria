import type { Point } from './geometry';

/** What happened in a step, for pictures, sounds and messages. */
export type GameEvent =
  | { type: 'attack-started'; skillId: string; at: Point; facing: Point }
  | { type: 'dashed'; at: Point; facing: Point }
  /** The moment in which an attack hits. */
  | { type: 'attack-struck'; skillId: string; at: Point; facing: Point }
  | {
      type: 'monster-hit';
      monsterId: number;
      skillId: string;
      damage: number;
      critical: boolean;
      /** How long it is stunned. 0 = not at all. */
      stunMs: number;
      at: Point;
    }
  | { type: 'monster-defeated'; monsterId: number; at: Point }
  | { type: 'monster-alerted'; monsterId: number; at: Point }
  /** It leaps or begins to charge. */
  | { type: 'monster-struck'; monsterId: number; at: Point }
  | { type: 'monster-landed'; monsterId: number; at: Point }
  | { type: 'monster-returned'; monsterId: number; at: Point }
  /** guarded = a buff took a part of the damage. */
  | { type: 'player-hit'; damage: number; guarded: boolean; at: Point }
  | { type: 'buff-started'; buffId: string; at: Point }
  | { type: 'buff-ended'; buffId: string; at: Point }
  | { type: 'player-defeated'; at: Point }
  | { type: 'player-respawned'; at: Point }
  | { type: 'refused'; reason: 'cooldown' | 'missing' }
  | { type: 'experience'; amount: number; at: Point }
  | { type: 'level-up'; level: number; at: Point }
  /** itemId null = coins. */
  | { type: 'loot-taken'; itemId: string | null; count: number; at: Point }
  | { type: 'item-used'; itemId: string; at: Point }
  | { type: 'quest-accepted'; questId: string }
  | { type: 'quest-progress'; questId: string }
  | { type: 'quest-ready'; questId: string }
  | { type: 'quest-completed'; questId: string }
  | { type: 'portal-closed'; portalId: string; at: Point }
  | { type: 'map-entered'; mapId: string };
