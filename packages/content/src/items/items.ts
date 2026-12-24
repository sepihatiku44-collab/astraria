import type { ItemDefinition } from '@aetheria/shared';

export const items: readonly ItemDefinition[] = [
  {
    id: 'clover-tea',
    name: 'Clover Tea',
    description: 'Gives back 30 HP at once, and 5 more every second for 8 seconds.',
    kind: 'consumable',
    stack: 20,
    use: {
      heal: 30,
      buff: { durationMs: 8000, damageTaken: 1, damageDealt: 1, healing: 5 },
      cooldownMs: 10_000,
      sfxId: 'drink',
    },
  },
  {
    id: 'puff-dew',
    name: 'Puff Dew',
    description: 'A drop that never dries. Alchemists will want it one day.',
    kind: 'material',
    stack: 99,
  },
  {
    id: 'boar-moss',
    name: 'Boar Moss',
    description: 'Soft, green, and still a little warm. With luck it has a clover in it.',
    kind: 'material',
    stack: 99,
  },
];
