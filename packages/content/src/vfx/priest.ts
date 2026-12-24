import { casting, defineVfx, dim, flash, particles, shake, sprite } from './define';

const STAFF = { x: 36, y: -42 };
const bloomHit = [
  sprite('bloom-impact', { on: 'hit', place: 'hit' }),
  particles('mote-bloom', 'burst', 5, {
    on: 'hit',
    place: 'hit',
    gravity: 100,
    lifeMs: [400, 800],
  }),
];
const spark = (id: string) =>
  defineVfx(
    id,
    [
      sprite('bloom-impact', { on: 'release', offset: STAFF, scale: 0.6 }),
      particles('mote-bloom', 'ahead', 3, { on: 'release', offset: STAFF }),
      ...bloomHit,
    ],
    { spriteId: 'bloom-spark', trailId: 'mote-bloom', startsAbove: 15 },
  );

export const priestVfx = [
  spark('priest-spark-1'),
  spark('priest-spark-2'),
  defineVfx(
    'priest-spark-3',
    [
      particles(['mote-bloom', 'mote-gold'], 'gather', 3, {
        repeat: { times: 4, everyMs: 45 },
        offset: { x: 4, y: -74 },
        speed: [120, 200],
        lifeMs: [180, 280],
      }),
      sprite('bloom-impact', { on: 'release', offset: STAFF }),
      sprite('bloom-rays', {
        on: 'release',
        offset: STAFF,
        holdMs: 120,
        fadeOutMs: 120,
        scale: 0.5,
        extra: true,
      }),
      particles('mote-bloom', 'ahead', 8, { on: 'release', offset: STAFF, speed: [80, 220] }),
      ...bloomHit,
    ],
    { spriteId: 'bloom-spark', trailId: 'mote-bloom', startsAbove: 15 },
  ),

  defineVfx('radiant-pulse', [
    dim(0x2a1226, 0.4, { forMs: 900 }),
    ...casting(
      { circle: 'bloom-circle', aura: 'bloom-aura', light: 'glow-bloom', mote: 'mote-bloom' },
      350,
    ),
    sprite('bloom-circle', {
      on: 'release',
      holdMs: 460,
      fadeOutMs: 260,
      onGround: true,
      layer: 'ground',
    }),
    sprite('bloom-rays', {
      on: 'release',
      holdMs: 420,
      fadeInMs: 60,
      fadeOutMs: 220,
      offset: { x: 0, y: -46 },
      layer: 'back',
    }),
    sprite('bloom-ring', { on: 'strike', strikes: [0], onGround: true, scale: 0.6 }),
    sprite('bloom-ring', { on: 'strike', strikes: [1], onGround: true, scale: 0.8 }),
    sprite('bloom-ring', { on: 'last', onGround: true, scale: 1.1 }),
    sprite('bloom-pillar', { on: 'last', onGround: true, layer: 'back', scale: 0.9, alpha: 0.6 }),
    // A cloud, not only light, and behind the priest: nobody may get lost in white
    sprite('bloom-burst', {
      ...{ on: 'last', offset: { x: 0, y: -40 }, scale: 0.9, extra: true },
      ...{ layer: 'back', blend: 'normal', alpha: 0.85 },
    }),
    particles(['mote-bloom', 'mote-gold'], 'burst', 9, {
      ...{
        on: 'strike',
        offset: { x: 0, y: -40 },
        speed: [70, 230],
        lifeMs: [450, 900],
        gravity: 70,
      },
    }),
    // The light comes back to the priest
    particles('mote-gold', 'rise', 2, {
      ...{ on: 'last', repeat: { times: 9, everyMs: 45 }, spread: { x: 20, y: 4 }, follow: true },
      ...{ speed: [40, 110], lifeMs: [500, 800] },
    }),
    flash(0xfff2dc, 0.22, { on: 'last' }),
    shake(2, 200, { on: 'last' }),
    ...bloomHit,
  ]),

  // A lotus as tall as a house opens, and its light falls on everyone
  defineVfx('lotus-sanctuary', [
    dim(0x240a22, 0.62, { forMs: 2300 }),
    ...casting(
      { circle: 'bloom-circle', aura: 'bloom-aura', light: 'glow-bloom', mote: 'mote-bloom' },
      980,
    ),
    sprite('bloom-circle', {
      delayMs: 500,
      holdMs: 1500,
      fadeInMs: 300,
      fadeOutMs: 320,
      onGround: true,
      layer: 'ground',
      scale: 1.7,
      alpha: 0.65,
    }),
    particles(['mote-bloom', 'mote-gold'], 'gather', 3, {
      ...{ delayMs: 300, repeat: { times: 15, everyMs: 45 }, offset: { x: 0, y: -84 } },
      ...{ speed: [160, 280], lifeMs: [300, 460] },
    }),
    // It grows while the priest still prays
    sprite('bloom-lotus', {
      ...{ delayMs: 860, onGround: true, layer: 'back', scale: 1.1 },
      blend: 'normal', // a flower, not only light
    }),
    sprite('bloom-rays', {
      delayMs: 900,
      holdMs: 1180,
      fadeInMs: 200,
      fadeOutMs: 300,
      offset: { x: 0, y: -70 },
      layer: 'back',
      scale: 1.4,
    }),
    ...[0, 1, 2, 3, 4].flatMap((strike) => [
      sprite('bloom-pillar', {
        on: 'strike',
        strikes: [strike],
        place: 'area',
        onGround: true,
        layer: 'back',
        scale: 0.8,
        alpha: 0.7,
      }),
      sprite('bloom-pillar', {
        on: 'strike',
        strikes: [strike],
        delayMs: 70,
        place: 'area',
        onGround: true,
        layer: 'back',
        scale: 0.6,
        alpha: 0.6,
        extra: true,
      }),
      sprite('bloom-ring', {
        ...{ on: 'strike', strikes: [strike], onGround: true },
        ...{ scale: 0.8, alpha: 0.6 },
      }),
    ]),
    shake(1, 800, { on: 'release' }),
    particles('mote-bloom', 'fall', 3, {
      ...{ on: 'release', repeat: { times: 16, everyMs: 60 }, offset: { x: 0, y: -160 } },
      ...{ spread: { x: 170, y: 20 }, speed: [40, 100], lifeMs: [1000, 1700] },
    }),
    // The bloom
    sprite('bloom-pillar', { on: 'last', onGround: true, layer: 'back', scale: 1.7, alpha: 0.8 }),
    sprite('bloom-burst', {
      ...{ on: 'last', offset: { x: 0, y: -62 }, scale: 1.5 },
      ...{ layer: 'back', blend: 'normal' },
    }),
    sprite('bloom-burst', {
      on: 'last',
      delayMs: 80,
      blend: 'normal',
      offset: { x: 104, y: -24 },
      onGround: true,
      extra: true,
    }),
    sprite('bloom-burst', {
      on: 'last',
      delayMs: 110,
      blend: 'normal',
      offset: { x: -104, y: -24 },
      onGround: true,
      extra: true,
    }),
    sprite('bloom-ring', { on: 'last', onGround: true, scale: 1.3 }),
    sprite('glow-bloom', {
      on: 'last',
      holdMs: 420,
      fadeOutMs: 460,
      offset: { x: 0, y: -60 },
      layer: 'back',
    }),
    particles(['mote-bloom', 'mote-gold'], 'burst', 56, {
      ...{ on: 'last', offset: { x: 0, y: -64 }, spread: { x: 40, y: 16 } },
      ...{ speed: [90, 360], lifeMs: [900, 1700], gravity: 80 },
    }),
    flash(0xfff4e2, 0.5, { on: 'last', forMs: 260 }),
    shake(5, 420, { on: 'last' }),
    particles('mote-gold', 'rise', 3, {
      ...{ on: 'last', delayMs: 120, repeat: { times: 14, everyMs: 55 }, spread: { x: 120, y: 6 } },
      ...{ speed: [40, 120], lifeMs: [600, 1100] },
    }),
    ...bloomHit,
  ]),
];
