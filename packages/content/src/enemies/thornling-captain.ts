import type { EnemyDefinition } from '@astraria/shared';

/** Leader of the Mosslings: a walking briar with a flower for a crown. Slow, but hits hard. */
export const thornlingCaptain: EnemyDefinition = {
  id: 'thornling-captain',
  name: 'Thornling Captain',
  body: { width: 44, height: 50 },
  stats: { maxHp: 300, attack: 20, defense: 8 },
  xp: 55,
  poise: 200,
  poiseRecoveryMs: 2600,
  patrolSpeed: 22,
  chaseSpeed: 58,
  detectRange: { x: 210, y: 70 },
  leashRange: 170,
  detectMs: 620,
  attack: {
    id: 'thornling-slam',
    range: 66,
    windupMs: 760,
    recoverMs: 1100,
    hitboxId: 'thornling-slam',
    damageCoefficient: 1.2,
    lungeSpeed: 170,
  },
};
