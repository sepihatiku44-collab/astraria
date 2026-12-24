import type { EnemyDefinition } from '@astraria/shared';

/** Basic melee enemy of Sunleaf Meadow: a walking clump of moss that defends its patch. */
export const mossling: EnemyDefinition = {
  id: 'mossling',
  name: 'Mossling',
  body: { width: 24, height: 24 },
  stats: { maxHp: 70, attack: 16, defense: 4 },
  xp: 10,
  poise: 40,
  poiseRecoveryMs: 1300,
  patrolSpeed: 28,
  chaseSpeed: 66,
  detectRange: { x: 130, y: 44 },
  leashRange: 150,
  detectMs: 380,
  attack: {
    id: 'mossling-headbutt',
    range: 40,
    windupMs: 520,
    recoverMs: 850,
    hitboxId: 'mossling-headbutt',
    damageCoefficient: 1,
    lungeSpeed: 150,
  },
};
