import type { GearDefinition, GearSet, GearSlot } from '@aetheria/shared';

const item = (
  id: string,
  slot: GearSlot,
  name: string,
  description: string,
  more: Partial<GearDefinition> = {},
): GearDefinition => ({
  id,
  name,
  slot,
  description,
  hides: [],
  pressesHair: false,
  earned: false,
  ...more,
});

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
  item('lily-staff', 'weapon', 'Lily Staff', 'The bud opens when somebody nearby gets well.'),
  item('lily-habit', 'body', 'Lily Habit', 'Washed in well water, dried in the sun.'),
  item('willow-bow', 'weapon', 'Willow Bow', 'It bends, but it does not weep.'),
  item('feather-quiver', 'offhand', 'Feather Quiver', 'Every arrow has flown before, as a bird.'),
  item('fern-jerkin', 'body', 'Fern Jerkin', 'Stand still, and moths sit down on it.'),
  item('spark-rod', 'weapon', 'Spark Rod', 'Point the star away from curtains.'),
  item('pocket-grimoire', 'offhand', 'Pocket Grimoire', 'Half spells, half shopping lists.'),
  item('dusk-coat', 'body', 'Dusk Coat', 'Some of its buttons are real stars.'),
  item('reed-saber', 'weapon', 'Reed Saber', 'It bows to the wind, and to nobody else.'),
  item('swallow-coat', 'body', 'Swallow Coat', 'Cut so that the air can go through first.'),
  item('swallow-tails', 'accessory-1', 'Swallow Tails', 'They point to where summer is.'),
  item('oathcleaver', 'weapon', 'Oathcleaver', 'Too heavy to lift for a lie.'),
  item('banner-plate', 'body', 'Banner Plate', 'Every dent has a story, and it tells them.'),
  item('banner-cloak', 'accessory-1', 'Banner Cloak', 'It was a flag once. It still is.'),
  item('right-fang', 'weapon', 'Right Fang', 'Always quarrels with the left one.'),
  item('left-fang', 'offhand', 'Left Fang', 'Always quarrels with the right one.'),
  item('ember-vest', 'body', 'Ember Vest', 'Warm, even with this few buttons.'),
  item('fang-band', 'head', 'Fang Band', 'Keeps the hair out of the eyes, mostly.'),
  item('whisper-dirk', 'weapon', 'Whisper Dirk', 'You will not hear this one.'),
  item('echo-dirk', 'offhand', 'Echo Dirk', 'You will not hear this one either.'),
  item('evening-garb', 'body', 'Evening Garb', 'The colour of the minute after sunset.'),
  item('evening-cowl', 'head', 'Evening Cowl', 'Nobody remembers the face in it.', {
    pressesHair: true,
  }),
  item('river-wraps', 'weapon', 'River Wraps', 'Cloth, a little jade, and ten thousand mornings.'),
  item('temple-gi', 'body', 'Temple Gi', 'The sash is tied by somebody who has time.'),
  item('bead-string', 'accessory-1', 'Bead String', 'One bead for every time you kept calm.'),
  item('orrery-staff', 'weapon', 'Orrery Staff', 'The small planet is never late.'),
  item('little-moon', 'offhand', 'Little Moon', 'It follows you home if you let it.'),
  item('comet-robe', 'body', 'Comet Robe', 'The hem is still a little burnt.'),
  item('comet-circlet', 'head', 'Comet Circlet', 'It sheds a spark whenever you have an idea.'),
  item('lantern-crozier', 'weapon', 'Lantern Crozier', 'Its light was lit from another light.'),
  item('vigil-robe', 'body', 'Vigil Robe', 'Warm enough for a whole night of waiting.'),
  item('vigil-veil', 'head', 'Vigil Veil', 'It moves a little when nobody breathes.', {
    pressesHair: true,
  }),
  item('dipper-staff', 'weapon', 'Dipper Staff', 'It is always a little full.'),
  item('wellwater-robe', 'body', 'Wellwater Robe', 'It dries at once, and drips at once.'),
  item('ripple-hat', 'head', 'Ripple Hat', 'Three rings, as if somebody had thrown a stone.', {
    pressesHair: true,
  }),
  item('acorn-sling', 'weapon', 'Acorn Sling', 'The best acorns are the ones that come back.'),
  item('thicket-coat', 'body', 'Thicket Coat', 'Five pockets, and somebody asleep in one.'),
  item('fox-hood', 'head', 'Fox Hood', 'Bramble gave the fur. Bramble has enough.', {
    pressesHair: true,
  }),
  item('dawnquill', 'weapon', 'Dawnfeather Quill', 'It writes only one word: morning.'),
  item('dawn-mirror', 'offhand', 'Dawnfeather Mirror', 'It shows the sun, even at night.'),
  item('dawn-diadem', 'head', 'Dawnfeather Diadem', 'The wings beat when you laugh.', {
    pressesHair: true,
  }),
  item('dawn-raiment', 'body', 'Dawnfeather Raiment', 'Woven from the first light of spring.'),
  item('dawn-gloves', 'gloves', 'Dawnfeather Gloves', 'So white that you fear to touch anything.'),
  item('dawn-boots', 'boots', 'Dawnfeather Boots', 'They leave no prints in the dew.'),
  item('dawn-mantle', 'accessory-1', 'Dawnfeather Mantle', 'It smells of warm bread.'),
  item('emberfang', 'weapon', 'Emberwyrm Fang', 'Older than the mountain, and just as warm.'),
  item('ember-ward', 'offhand', 'Emberwyrm Ward', 'One scale. The wyrm did not miss it.'),
  item('ember-horns', 'head', 'Emberwyrm Horns', 'Mind the door frames.', { pressesHair: true }),
  item('ember-scale', 'body', 'Emberwyrm Scale', 'It has never been cold in winter.'),
  item('ember-claws', 'gloves', 'Emberwyrm Claws', 'Good for chestnuts, bad for letters.'),
  item('ember-treads', 'boots', 'Emberwyrm Treads', 'Snow gets out of their way.'),
  item('ember-cloak', 'accessory-1', 'Emberwyrm Cloak', 'Burnt at the edge, on purpose.'),
  item('moonsickle', 'weapon', 'Moonwhisper Sickle', 'It waxes and wanes with the real one.'),
  item('moon-disc', 'offhand', 'Moonwhisper Disc', 'Hold it to your ear and hear the tide.'),
  item('moon-hood', 'head', 'Moonwhisper Hood', 'The ears are only for show. Probably.', {
    pressesHair: true,
  }),
  item('moon-gown', 'body', 'Moonwhisper Gown', 'Every star on it has a name.'),
  item('moon-gloves', 'gloves', 'Moonwhisper Gloves', 'For picking flowers that open at night.'),
  item('moon-slippers', 'boots', 'Moonwhisper Slippers', 'Cats approve of them.'),
  item('moon-shawl', 'accessory-1', 'Moonwhisper Shawl', 'Light as a yawn.'),
  item('clover-charm', 'accessory-2', 'Clover Charm', 'Made by Pella. You earned it.', {
    earned: true,
  }),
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
  {
    id: 'dawnfeather',
    name: 'Dawnfeather',
    pieces: [
      ...['dawnquill', 'dawn-mirror', 'dawn-diadem', 'dawn-raiment'],
      ...['dawn-gloves', 'dawn-boots', 'dawn-mantle'],
    ],
  },
  {
    id: 'emberwyrm',
    name: 'Emberwyrm',
    pieces: [
      ...['emberfang', 'ember-ward', 'ember-horns', 'ember-scale'],
      ...['ember-claws', 'ember-treads', 'ember-cloak'],
    ],
  },
  {
    id: 'moonwhisper',
    name: 'Moonwhisper',
    pieces: [
      ...['moonsickle', 'moon-disc', 'moon-hood', 'moon-gown'],
      ...['moon-gloves', 'moon-slippers', 'moon-shawl'],
    ],
  },
];
