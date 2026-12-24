import type { NpcDefinition } from '@astraria/shared';

export const npcs: readonly NpcDefinition[] = [
  {
    id: 'warden-mira',
    name: 'Warden Mira',
    smallTalk: [
      'The meadow is quiet again, and so is my lantern. That is your work.',
      'Take fresh potions whenever you pass by. The road to Asterhaven opens soon.',
    ],
    restock: [
      { itemId: 'sunpetal-potion', quantity: 5 },
      { itemId: 'moondew-potion', quantity: 3 },
    ],
  },
];
