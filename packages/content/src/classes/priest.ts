import type { ClassDefinition } from '@astraria/shared';
import { comboHit, heroBody, heroMovement } from './define';

/** Drawn as the Bloom Priest. The skills hurt enemies and heal the priest. */
export const priest: ClassDefinition = {
  id: 'priest',
  name: 'Bloom Priest',
  summary: 'Light and flowers that hurt enemies and heal you.',
  body: heroBody,
  stats: {
    maxHp: 104,
    maxMp: 84,
    mpPerSecond: 5,
    attack: 12,
    defense: 6,
    criticalChance: 0.08,
  },
  growth: { maxHp: 12, maxMp: 5, attack: 1.7, defense: 0.7 },
  movement: heroMovement(126),
  combo: [
    comboHit('priest-spark-1', {
      ...{ startupMs: 100, recoveryMs: 190, cancelFromMs: 235, hitboxId: 'priest-spark' },
      ...{ damageCoefficient: 0.9, maxTargets: 1, lungeSpeed: 0, sfxId: 'spark' },
    }),
    comboHit('priest-spark-2', {
      ...{ startupMs: 100, recoveryMs: 200, cancelFromMs: 245, hitboxId: 'priest-spark' },
      ...{ damageCoefficient: 0.95, maxTargets: 1, lungeSpeed: 0, sfxId: 'spark' },
    }),
    comboHit('priest-spark-3', {
      ...{ startupMs: 180, recoveryMs: 300, cancelFromMs: 450, hitboxId: 'priest-blossom' },
      ...{ damageCoefficient: 1.6, maxTargets: 3, lungeSpeed: 0, sfxId: 'orb' },
    }),
  ],
  skillIds: ['radiant-pulse', 'lotus-sanctuary'],
};
