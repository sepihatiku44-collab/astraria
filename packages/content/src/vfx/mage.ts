import { casting, defineVfx, dim, flash, particles, shake, sprite } from './define';

const STAFF = { x: 44, y: -40 };
const boltHit = [
  sprite('arcane-impact', { on: 'hit', place: 'hit' }),
  particles('mote-arcane', 'burst', 6, { on: 'hit', place: 'hit', gravity: 200 }),
];
const bolt = (id: string) =>
  defineVfx(
    id,
    [
      sprite('arcane-impact', { on: 'release', offset: STAFF, scale: 0.6 }),
      particles('mote-arcane', 'ahead', 4, { on: 'release', offset: STAFF }),
      ...boltHit,
    ],
    { spriteId: 'arcane-bolt', trailId: 'mote-arcane', startsAbove: 13 },
  );
const frostHit = [
  sprite('frost-impact', { on: 'hit', place: 'hit' }),
  particles('mote-frost', 'burst', 5, { on: 'hit', place: 'hit', gravity: 260 }),
];

export const mageVfx = [
  bolt('mage-bolt-1'),
  bolt('mage-bolt-2'),
  defineVfx(
    'mage-bolt-3',
    [
      particles('mote-arcane', 'gather', 3, {
        repeat: { times: 4, everyMs: 45 },
        offset: { x: 4, y: -78 },
        speed: [120, 200],
        lifeMs: [180, 280],
      }),
      sprite('arcane-impact', { on: 'release', offset: STAFF }),
      particles('mote-arcane', 'ahead', 9, { on: 'release', offset: STAFF, speed: [90, 240] }),
      ...boltHit,
    ],
    { spriteId: 'arcane-orb', trailId: 'mote-arcane', startsAbove: 13 },
  ),

  defineVfx('frost-ring', [
    dim(0x081a3c, 0.45, { forMs: 1050 }),
    ...casting(
      { circle: 'frost-circle', aura: 'arcane-aura', light: 'glow-frost', mote: 'mote-frost' },
      340,
    ),
    sprite('frost-circle', {
      on: 'release',
      holdMs: 520,
      fadeOutMs: 260,
      onGround: true,
      layer: 'ground',
    }),
    // The first ring grows close to the mage, the second one further out
    sprite('frost-wave', { on: 'release', onGround: true, scale: 0.7 }),
    sprite('frost-crystal-c', {
      on: 'release',
      offset: { x: 44, y: 2 },
      onGround: true,
      blend: 'normal',
    }),
    sprite('frost-crystal-c', {
      on: 'release',
      delayMs: 30,
      offset: { x: -44, y: 2 },
      onGround: true,
      blend: 'normal',
    }),
    sprite('frost-wave', { on: 'strike', strikes: [1], onGround: true }),
    sprite('frost-crystal-a', {
      on: 'strike',
      strikes: [1],
      offset: { x: 98, y: 2 },
      onGround: true,
      blend: 'normal',
    }),
    sprite('frost-crystal-b', {
      on: 'strike',
      strikes: [1],
      delayMs: 40,
      offset: { x: -98, y: 2 },
      onGround: true,
      blend: 'normal',
    }),
    shake(1, 120, { on: 'strike', strikes: [0, 1] }),
    particles('mote-frost', 'fall', 2, {
      ...{ on: 'release', repeat: { times: 10, everyMs: 55 }, offset: { x: 0, y: -110 } },
      ...{ spread: { x: 140, y: 20 }, speed: [30, 80], lifeMs: [900, 1400], extra: true },
    }),
    // Everything breaks
    sprite('frost-burst', { on: 'last', offset: { x: 98, y: -10 }, onGround: true }),
    sprite('frost-burst', { on: 'last', delayMs: 40, offset: { x: -98, y: -10 }, onGround: true }),
    sprite('frost-wave', { on: 'last', onGround: true, scale: 1.1, extra: true }),
    particles('mote-frost', 'fountain', 30, {
      ...{ on: 'last', spread: { x: 110, y: 6 }, offset: { x: 0, y: -14 } },
      ...{ speed: [90, 260], lifeMs: [500, 950], gravity: 360 },
    }),
    flash(0xe4f8ff, 0.26, { on: 'last' }),
    shake(3, 260, { on: 'last' }),
    ...frostHit,
  ]),

  // A gate opens in the sky. Three meteors, then the star itself
  defineVfx('falling-star', [
    dim(0x14062c, 0.68, { forMs: 2150 }),
    ...casting(
      { circle: 'arcane-circle', aura: 'arcane-aura', light: 'glow-arcane', mote: 'mote-arcane' },
      1080,
    ),
    sprite('arcane-sky', {
      delayMs: 300,
      holdMs: 1200,
      fadeInMs: 260,
      fadeOutMs: 260,
      offset: { x: 70, y: -176 },
      layer: 'back',
    }),
    sprite('arcane-sky', {
      delayMs: 520,
      holdMs: 1000,
      fadeInMs: 220,
      fadeOutMs: 240,
      offset: { x: 70, y: -156 },
      scale: 0.6,
      layer: 'back',
      extra: true,
    }),
    sprite('glow-arcane', {
      delayMs: 420,
      holdMs: 1100,
      fadeInMs: 300,
      fadeOutMs: 300,
      offset: { x: 70, y: -170 },
      layer: 'back',
    }),
    particles('mote-arcane', 'gather', 3, {
      ...{ delayMs: 420, repeat: { times: 14, everyMs: 45 }, offset: { x: 70, y: -170 } },
      ...{ speed: [150, 260], lifeMs: [300, 460] },
    }),

    // Meteors leave before their strike, so they land with it
    ...(
      [
        [-60, 20],
        [90, 150],
        [30, 300],
      ] as const
    ).flatMap(([x, atMs]) => [
      sprite('fire-star', {
        ...{ on: 'start', delayMs: 1100 + atMs - 260, offset: { x: x - 150 + 40, y: -200 } },
        ...{ velocity: { x: 600, y: 760 }, holdMs: 260, scale: 0.55, onGround: false },
      }),
      sprite('fire-blast', {
        on: 'release',
        delayMs: atMs,
        offset: { x: x + 40, y: -8 },
        onGround: true,
      }),
      particles('mote-fire', 'fountain', 9, {
        ...{
          on: 'release',
          delayMs: atMs,
          offset: { x: x + 40, y: -8 },
          gravity: 380,
          speed: [90, 250],
        },
      }),
    ]),
    shake(2, 120, { on: 'strike', strikes: [0, 1, 2] }),

    // The great star
    sprite('fire-star', {
      ...{
        on: 'release',
        delayMs: 160,
        offset: { x: -190, y: -300 },
        velocity: { x: 640, y: 690 },
      },
      ...{ holdMs: 420, scale: 1.35 },
    }),
    sprite('fire-explosion', { on: 'last', offset: { x: 78, y: -22 }, onGround: true, scale: 1.3 }),
    sprite('fire-pillar', { on: 'last', offset: { x: 78, y: 0 }, onGround: true, scale: 1.2 }),
    sprite('fire-wave', { on: 'last', offset: { x: 78, y: 0 }, onGround: true, scale: 1.1 }),
    sprite('fire-cracks', {
      on: 'last',
      offset: { x: 78, y: 0 },
      onGround: true,
      layer: 'ground',
      scale: 1.4,
    }),
    sprite('glow-fire', {
      on: 'last',
      holdMs: 420,
      fadeOutMs: 420,
      offset: { x: 78, y: -40 },
      layer: 'back',
    }),
    sprite('fire-blast', {
      on: 'last',
      delayMs: 130,
      offset: { x: -20, y: -8 },
      onGround: true,
      extra: true,
    }),
    sprite('fire-blast', {
      on: 'last',
      delayMs: 190,
      offset: { x: 176, y: -8 },
      onGround: true,
      extra: true,
    }),
    particles('mote-fire', 'fountain', 52, {
      ...{ on: 'last', offset: { x: 78, y: -10 }, spread: { x: 40, y: 4 } },
      ...{ speed: [140, 440], lifeMs: [600, 1300], gravity: 380 },
    }),
    flash(0xfff0d0, 0.5, { on: 'last', forMs: 240 }),
    shake(7, 600, { on: 'last' }),

    // The ground keeps burning for a while
    sprite('fire-flames', {
      ...{ on: 'last', delayMs: 260, holdMs: 800, fadeInMs: 120, fadeOutMs: 420 },
      ...{ offset: { x: 78, y: 0 }, spread: { x: 12, y: 0 }, onGround: true },
    }),
    ...[-6, 160].map((x) =>
      sprite('fire-flames', {
        ...{ on: 'last', delayMs: 320, holdMs: 640, fadeInMs: 120, fadeOutMs: 420 },
        ...{ offset: { x, y: 0 }, onGround: true, scale: 0.7, extra: true },
      }),
    ),
    particles('mote-fire', 'rise', 3, {
      ...{ on: 'last', delayMs: 260, repeat: { times: 14, everyMs: 60 }, offset: { x: 78, y: 0 } },
      ...{ spread: { x: 110, y: 6 }, speed: [40, 120], lifeMs: [600, 1200] },
    }),
    sprite('fire-impact', { on: 'hit', place: 'hit' }),
    particles('mote-fire', 'burst', 5, { on: 'hit', place: 'hit', gravity: 260 }),
  ]),
];
