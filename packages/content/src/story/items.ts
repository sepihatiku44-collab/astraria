import type { ItemDefinition } from '@astraria/shared';

/** The database keeps a copy for its checks: see supabase/migrations. */
export const items: readonly ItemDefinition[] = [
  {
    id: 'sunpetal-potion',
    version: 1,
    name: 'Sunpetal Potion',
    description: 'Warm like a summer morning. Gives back 40% of your HP.',
    category: 'consumable',
    maxStack: 50,
    restores: { hp: 0.4, mp: 0 },
  },
  {
    id: 'moondew-potion',
    version: 1,
    name: 'Moondew Potion',
    description: 'Cold and a little sweet. Gives back 50% of your MP.',
    category: 'consumable',
    maxStack: 50,
    restores: { hp: 0, mp: 0.5 },
  },
];

/** On the quick buttons, in this order. */
export const QUICK_ITEMS = ['sunpetal-potion', 'moondew-potion'] as const;
