import type { ClassDefinition } from '@astraria/shared';
import { comboHit, heroBody, heroMovement } from './define';

/** Drawn as the Blade Dancer with two blades. Fast, with many critical hits. */
export const assassin: ClassDefinition = {
  id: 'assassin',
  name: 'Blade Dancer',
  summary: 'Two blades and a storm of petals. The fastest of all.',
  body: heroBody,
  stats: {
    maxHp: 94,
    maxMp: 64,
    mpPerSecond: 4,
    attack: 13,
    defense: 5,
    criticalChance: 0.22,
  },
  growth: { maxHp: 11, maxMp: 4, attack: 1.9, defense: 0.6 },
  movement: heroMovement(150),
  combo: [
    comboHit('assassin-fang-1', {
      ...{ startupMs: 55, recoveryMs: 150, cancelFromMs: 160 },
      ...{ damageCoefficient: 0.75, maxTargets: 2, lungeSpeed: 90, sfxId: 'blade-1' },
    }),
    comboHit('assassin-fang-2', {
      ...{ startupMs: 55, recoveryMs: 160, cancelFromMs: 165 },
      ...{ damageCoefficient: 0.8, maxTargets: 2, lungeSpeed: 90, sfxId: 'blade-2' },
    }),
    comboHit('assassin-fang-3', {
      ...{ startupMs: 110, recoveryMs: 250, cancelFromMs: 340 },
      ...{ damageCoefficient: 1.5, maxTargets: 3, lungeSpeed: 130, sfxId: 'blade-3' },
    }),
  ],
  skillIds: ['twin-fang', 'petal-waltz'],
};
