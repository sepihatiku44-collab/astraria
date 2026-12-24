/** Things that happened in one step. The game turns them into effects, a server could log them. */
type EventBody =
  | {
      type: 'hit';
      attackerId: string;
      targetId: string;
      attackId: string;
      /** Which strike of the attack it was, from 0. */
      strike: number;
      damage: number;
      critical: boolean;
      /** Middle of the hit, for effects. */
      x: number;
      y: number;
    }
  | { type: 'attack-started'; actorId: string; attackId: string }
  | { type: 'healed'; actorId: string; resource: 'hp' | 'mp'; amount: number; x: number; y: number }
  | { type: 'item-used'; itemId: string }
  | { type: 'item-refused'; itemId: string; reason: 'cooldown' | 'full' }
  | { type: 'skill-refused'; skillId: string; reason: 'cooldown' | 'mp' | 'locked' }
  | { type: 'jumped'; actorId: string; inAir: boolean }
  | { type: 'landed'; actorId: string }
  | { type: 'enemy-noticed'; enemyId: string }
  | { type: 'enemy-spawned'; enemyId: string }
  | { type: 'enemy-defeated'; enemyId: string; groupId: string; x: number; y: number }
  | { type: 'player-defeated' }
  | { type: 'player-respawned' };

export type GameEvent = EventBody & {
  /** Counts up through the whole session, so logs can be put in order and compared. */
  eventId: number;
  tick: number;
};
export type Emit = (event: EventBody) => void;
