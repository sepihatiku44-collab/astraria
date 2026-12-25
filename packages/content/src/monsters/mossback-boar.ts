import type { MonsterDefinition } from '@aetheria/shared';
import { farPieces, meadowPieces } from '../gear/items';

/** Slow to anger and hard to stop: it charges in a straight line, so step aside. */
export const mossbackBoar: MonsterDefinition = {
  id: 'mossback-boar',
  name: 'Mossback Boar',
  radius: 12,
  stats: { maxHp: 138, power: 25, defense: 7 },
  patrolSpeed: 22,
  chaseSpeed: 68,
  patrolRadius: 62,
  aggroRange: 122,
  leashRange: 240,
  alertMs: 480,
  hitStunMs: 160,
  respawnMs: 11_000,
  experience: 28,
  coins: { min: 3, max: 8 },
  loot: [
    { itemId: 'boar-moss', chance: 0.8, min: 1, max: 2 },
    { itemId: 'clover-tea', chance: 0.22, min: 1, max: 1 },
  ],
  gear: [
    { chance: 0.15, pieces: meadowPieces },
    { chance: 0.05, pieces: farPieces },
  ],
  attack: {
    kind: 'charge',
    range: 104,
    overrun: 62,
    windupMs: 780,
    strikeMs: 480,
    recoverMs: 1100,
    impactRadius: 17,
    coefficient: 1.1,
  },
};
