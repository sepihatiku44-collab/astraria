import type { SkillDefinition } from '@astraria/shared';

export const cleave: SkillDefinition = {
  id: 'cleave',
  name: 'Cleave',
  classId: 'warrior',
  unlockLevel: 1,
  mpCost: 15,
  cooldownMs: 4000,
  castTimeMs: 180,
  recoveryMs: 260,
  hitboxId: 'warrior-cleave',
  damageCoefficient: 2.6,
  maxTargets: 6,
  statusEffectIds: [],
  animationId: 'warrior-cleave',
  vfxId: 'cleave',
  sfxId: 'cleave', // sound arrives in Phase 2
};
