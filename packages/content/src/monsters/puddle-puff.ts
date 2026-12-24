import type { MonsterDefinition } from '@aetheria/shared';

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
  attack: {
    range: 58,
    windupMs: 620,
    leapMs: 300,
    recoverMs: 800,
    impactRadius: 22,
    coefficient: 1,
  },
};
