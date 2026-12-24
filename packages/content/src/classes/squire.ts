import type { ClassDefinition } from '@aetheria/shared';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const squire: ClassDefinition = {
  id: 'squire',
  name: 'Squire',
  summary: 'A brave beginner with a short sword and a round shield.',
  look: { face: 'face-calm', hair: 'hair-windblown' },
  radius: 8,
  moveSpeed: 112,
  stats: { maxHp: 120, power: 20, defense: 6, criticalChance: 0.1 },
  basicAttack: {
    id: 'sword-swing',
    name: 'Attack',
    description: 'A quick swing at what is in front of you.',
    startupMs: 110,
    recoveryMs: 210,
    cooldownMs: 0,
    reach: 44,
    arc: 120,
    coefficient: 1,
    maxTargets: 2,
    knockback: 10,
    lunge: 6,
    sfxId: 'slash-1',
  },
  skills: [
    {
      id: 'crescent-strike',
      name: 'Crescent Strike',
      description: 'Lumen light gathers in the blade and bursts out in a wide arc.',
      startupMs: 300,
      recoveryMs: 340,
      cooldownMs: 3500,
      reach: 88,
      arc: 170,
      coefficient: 2.4,
      maxTargets: 8,
      knockback: 34,
      lunge: 14,
      sfxId: 'crescent-strike',
    },
  ],
};
