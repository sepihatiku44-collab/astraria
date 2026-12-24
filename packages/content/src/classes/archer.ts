import type { ClassDefinition } from '@astraria/shared';
import { comboHit, heroBody, heroMovement } from './define';

/** Drawn as the Ranger with a bow. The longest reach. */
export const archer: ClassDefinition = {
  id: 'archer',
  name: 'Ranger',
  summary: 'Bow, wind and a spirit falcon. The longest reach.',
  body: heroBody,
  stats: {
    maxHp: 90,
    maxMp: 64,
    mpPerSecond: 4,
    attack: 14,
    defense: 5,
    criticalChance: 0.16,
  },
  growth: { maxHp: 10, maxMp: 4, attack: 1.9, defense: 0.6 },
  movement: heroMovement(140),
  combo: [
    comboHit('archer-shot-1', {
      ...{ startupMs: 120, recoveryMs: 180, cancelFromMs: 240, hitboxId: 'archer-arrow' },
      ...{ damageCoefficient: 0.85, maxTargets: 1, lungeSpeed: 0, sfxId: 'arrow' },
    }),
    comboHit('archer-shot-2', {
      ...{ startupMs: 120, recoveryMs: 190, cancelFromMs: 250, hitboxId: 'archer-arrow' },
      ...{ damageCoefficient: 0.9, maxTargets: 1, lungeSpeed: 0, sfxId: 'arrow' },
    }),
    comboHit('archer-shot-3', {
      ...{ startupMs: 210, recoveryMs: 290, cancelFromMs: 460, hitboxId: 'archer-strong-arrow' },
      ...{ damageCoefficient: 1.6, maxTargets: 3, lungeSpeed: 0, sfxId: 'strong-arrow' },
    }),
  ],
  skillIds: ['piercing-arrow', 'spirit-falcon'],
};
