import type { SkillDefinition } from '@astraria/shared';

/** Gathers light, turns three times, then strikes the ground. A first guess, needs playtesting. */
export const cleave: SkillDefinition = {
  id: 'cleave',
  name: 'Cleave',
  classId: 'warrior',
  unlockLevel: 1,
  mpCost: 20,
  cooldownMs: 5000,
  castTimeMs: 360,
  recoveryMs: 300,
  hitboxId: 'warrior-cleave',
  damageCoefficient: 0.7,
  followUps: [
    { atMs: 120, hitboxId: 'warrior-cleave', damageCoefficient: 0.7 },
    { atMs: 240, hitboxId: 'warrior-cleave', damageCoefficient: 0.7 },
    { atMs: 480, hitboxId: 'warrior-cleave-burst', damageCoefficient: 1.8 },
  ],
  protectsUser: true,
  maxTargets: 6,
  statusEffectIds: [],
  animationId: 'warrior-cleave',
  vfxId: 'cleave',
  sfxId: 'cleave', // sound arrives in Phase 2
};
