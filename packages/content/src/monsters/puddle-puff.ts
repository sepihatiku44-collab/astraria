import type { MonsterDefinition } from '@aetheria/shared';
import { firstPieces } from '../gear/items';

export const puddlePuff: MonsterDefinition = {
  id: 'puddle-puff',
  name: 'Puddle Puff',
  radius: 9,
  stats: { maxHp: 64, power: 16, defense: 4 },
  patrolSpeed: 26,
  chaseSpeed: 62,
  patrolRadius: 54,
  aggroRange: 104,
  leashRange: 190,
  alertMs: 420,
  hitStunMs: 260,
  respawnMs: 7000,
  experience: 12,
  coins: { min: 1, max: 4 },
  loot: [
    { itemId: 'puff-dew', chance: 0.6, min: 1, max: 2 },
    { itemId: 'clover-tea', chance: 0.14, min: 1, max: 1 },
  ],
  gear: [{ chance: 0.12, pieces: firstPieces }],
  attack: {
    kind: 'leap',
    range: 58,
    overrun: 0,
    windupMs: 620,
    strikeMs: 300,
    recoverMs: 800,
    impactRadius: 22,
    coefficient: 1,
  },
};
