import type { ClassDefinition } from '@astraria/shared';
import { comboHit, heroBody, heroMovement } from './define';

/** Drawn as the Arcanist. Fights from far away and falls quickly. */
export const mage: ClassDefinition = {
  id: 'mage',
  name: 'Arcanist',
  summary: 'Ice, fire and falling stars. Strong from far away, but fragile.',
  body: heroBody,
  stats: {
    maxHp: 84,
    maxMp: 90,
    mpPerSecond: 5,
    attack: 15,
    defense: 4,
    criticalChance: 0.1,
  },
  growth: { maxHp: 9, maxMp: 6, attack: 2.1, defense: 0.5 },
  movement: heroMovement(124),
  combo: [
    comboHit('mage-bolt-1', {
      ...{ startupMs: 110, recoveryMs: 200, cancelFromMs: 250, hitboxId: 'mage-bolt' },
      ...{ damageCoefficient: 0.85, maxTargets: 1, lungeSpeed: 0, sfxId: 'bolt' },
    }),
    comboHit('mage-bolt-2', {
      ...{ startupMs: 110, recoveryMs: 210, cancelFromMs: 260, hitboxId: 'mage-bolt' },
      ...{ damageCoefficient: 0.9, maxTargets: 1, lungeSpeed: 0, sfxId: 'bolt' },
    }),
    comboHit('mage-bolt-3', {
      ...{ startupMs: 200, recoveryMs: 320, cancelFromMs: 480, hitboxId: 'mage-orb' },
      ...{ damageCoefficient: 1.6, maxTargets: 3, lungeSpeed: 0, sfxId: 'orb' },
    }),
  ],
  skillIds: ['frost-ring', 'falling-star'],
};
