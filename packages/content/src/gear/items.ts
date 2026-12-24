import type { GearDefinition, GearSet, GearSlot, WornGear } from '@aetheria/shared';

const item = (
  id: string,
  slot: GearSlot,
  name: string,
  description: string,
  more: Partial<GearDefinition> = {},
): GearDefinition => ({ id, name, slot, description, hides: [], pressesHair: false, ...more });

/** All gear that has pictures. It only changes how a hero looks: stats come with real loot. */
export const gear: readonly GearDefinition[] = [
  item('harbor-blade', 'weapon', 'Harbor Blade', 'A short sword that opens crates as well.'),
  item('tidebreaker', 'weapon', 'Tidebreaker', 'Lumen runs down the middle of this wide blade.'),
  item('well-staff', 'weapon', 'Well Staff', 'A drop of the first Lumen Well, in a ring of gold.'),
  item('sun-buckler', 'offhand', 'Sun Buckler', 'Eight rays, one for each wind of the harbor.'),
  item('tide-shield', 'offhand', 'Tide Shield', 'The sea wall in small, says the guard.'),
  item('tide-helm', 'head', 'Tidewarden Helm', 'Its fins are those of a flying fish.', {
    pressesHair: true,
  }),
  item('stargazer-hat', 'head', 'Stargazer Hat', 'The tip glows when somebody lies.', {
    pressesHair: true,
  }),
  item('squire-tunic', 'body', 'Squire Tunic', 'Light cloth with pouches for snacks.'),
  item(
    'tidewarden-plate',
    'body',
    'Tidewarden Plate',
    'Steel over navy cloth. It hums at high tide.',
  ),
  item('travel-gloves', 'gloves', 'Travel Gloves', 'Soft leather, a little salty.'),
  item('tide-gauntlets', 'gloves', 'Tidewarden Gauntlets', 'They never rust. Nobody knows why.'),
  item('travel-boots', 'boots', 'Travel Boots', 'Made for ten islands. They have seen two.'),
  item('tide-greaves', 'boots', 'Tidewarden Greaves', 'For standing where others are washed away.'),
  item('sea-cape', 'accessory-1', 'Sea Cape', 'Short enough to climb a mast.'),
  item('tidewarden-cloak', 'accessory-1', 'Tidewarden Cloak', 'Long, heavy, and proud of it.'),
  item('lantern-robe', 'costume', 'Lantern Robe', 'For the night when all the wells are lit.', {
    hides: ['body', 'gloves', 'accessory-1'],
  }),
];

export const gearSets: readonly GearSet[] = [
  {
    id: 'tidewarden',
    name: 'Tidewarden',
    pieces: [
      ...['tidebreaker', 'tide-shield', 'tide-helm', 'tidewarden-plate'],
      ...['tide-gauntlets', 'tide-greaves', 'tidewarden-cloak'],
    ],
  },
];

/** What a new Squire wears. */
export const startGear: WornGear = {
  weapon: 'harbor-blade',
  offhand: 'sun-buckler',
  body: 'squire-tunic',
  gloves: 'travel-gloves',
  boots: 'travel-boots',
  'accessory-1': 'sea-cape',
};
