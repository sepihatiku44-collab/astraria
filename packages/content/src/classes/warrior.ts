import type { ClassDefinition } from '@astraria/shared';
import { comboHit, heroBody, heroMovement } from './define';

/** Drawn as the Vanguard, with sword and shield. All numbers are a first guess: playtest them. */
export const warrior: ClassDefinition = {
  id: 'warrior',
  name: 'Vanguard',
  summary: 'Sword and storm. Strong up close, and hard to stop.',
  body: heroBody,
  stats: {
    maxHp: 120,
    maxMp: 60,
    mpPerSecond: 3.5,
    attack: 14,
    defense: 8,
    criticalChance: 0.08,
  },
  growth: { maxHp: 15, maxMp: 3, attack: 1.7, defense: 1.0 },
  movement: heroMovement(132),
  combo: [
    comboHit('warrior-slash-1', {
      ...{ startupMs: 80, recoveryMs: 190, cancelFromMs: 210 },
      ...{ damageCoefficient: 1, maxTargets: 3, lungeSpeed: 70, sfxId: 'slash-1' },
    }),
    comboHit('warrior-slash-2', {
      ...{ startupMs: 80, recoveryMs: 210, cancelFromMs: 220 },
      ...{ damageCoefficient: 1.1, maxTargets: 3, lungeSpeed: 80, sfxId: 'slash-2' },
    }),
    comboHit('warrior-slash-3', {
      ...{ startupMs: 140, recoveryMs: 300, cancelFromMs: 420 },
      ...{ damageCoefficient: 1.7, maxTargets: 4, lungeSpeed: 100, sfxId: 'slash-3' },
    }),
  ],
  skillIds: ['cleave', 'stormfall'],
};
