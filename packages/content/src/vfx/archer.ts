import { casting, defineVfx, dim, flash, particles, shake, sprite } from './define';

const BOW = { x: 34, y: -38 };
const windHit = [
  sprite('wind-impact', { on: 'hit', place: 'hit' }),
  particles('mote-wind', 'burst', 5, { on: 'hit', place: 'hit', gravity: 160, lifeMs: [350, 700] }),
];
const shot = (id: string) =>
  defineVfx(
    id,
    [
      sprite('wind-impact', { on: 'release', offset: BOW, scale: 0.6 }),
      particles('mote-wind', 'ahead', 3, { on: 'release', offset: BOW }),
      ...windHit,
    ],
    { spriteId: 'wind-arrow', trailId: 'mote-wind', startsAbove: 12 },
  );

export const archerVfx = [
  shot('archer-shot-1'),
  shot('archer-shot-2'),
  defineVfx(
    'archer-shot-3',
    [
      particles('mote-wind', 'gather', 3, {
        repeat: { times: 4, everyMs: 45 },
        offset: BOW,
        speed: [120, 200],
        lifeMs: [180, 280],
      }),
      sprite('wind-ring', {
        on: 'release',
        offset: { x: 44, y: -38 },
        holdMs: 140,
        fadeOutMs: 120,
      }),
      sprite('wind-impact', { on: 'release', offset: BOW }),
      particles('mote-wind', 'ahead', 8, { on: 'release', offset: BOW, speed: [90, 260] }),
      ...windHit,
    ],
    { spriteId: 'wind-arrow', trailId: 'mote-wind', startsAbove: 12 },
  ),

  defineVfx('piercing-arrow', [
    dim(0x05201c, 0.45, { forMs: 760 }),
    ...casting(
      { circle: 'wind-circle', aura: 'wind-aura', light: 'glow-wind', mote: 'mote-wind' },
      460,
    ),
    // Rings of wind stand in the way of the arrow
    sprite('wind-ring', {
      delayMs: 120,
      holdMs: 520,
      fadeInMs: 100,
      fadeOutMs: 160,
      offset: { x: 52, y: -38 },
      scale: 0.8,
    }),
    sprite('wind-ring', {
      delayMs: 220,
      holdMs: 440,
      fadeInMs: 100,
      fadeOutMs: 160,
      offset: { x: 92, y: -38 },
      scale: 1.1,
    }),
    sprite('wind-ring', {
      delayMs: 320,
      holdMs: 360,
      fadeInMs: 100,
      fadeOutMs: 160,
      offset: { x: 138, y: -38 },
      scale: 1.4,
    }),
    sprite('wind-beam', { on: 'release', offset: { x: 26, y: -38 } }),
    sprite('wind-flash', { on: 'release', offset: BOW }),
    sprite('wind-wave', { on: 'release', onGround: true, scale: 0.6, offset: { x: 10, y: 0 } }),
    particles('mote-wind', 'ahead', 30, {
      ...{ on: 'release', offset: { x: 40, y: -38 }, spread: { x: 20, y: 10 } },
      ...{ speed: [160, 520], lifeMs: [350, 800], repeat: { times: 2, everyMs: 90 } },
    }),
    flash(0xe8ffe6, 0.24, { on: 'release' }),
    shake(4, 260, { on: 'release' }),
    ...windHit,
  ]),

  // The falcon rises behind the archer, flies over the field, and dives
  defineVfx('spirit-falcon', [
    dim(0x041a1c, 0.66, { forMs: 2300 }),
    ...casting(
      { circle: 'wind-circle', aura: 'wind-aura', light: 'glow-wind', mote: 'mote-wind' },
      880,
    ),
    sprite('wind-burst', { delayMs: 300, offset: { x: -26, y: -96 }, scale: 0.6, layer: 'back' }),
    sprite('wind-falcon', {
      delayMs: 320,
      holdMs: 600,
      fadeInMs: 200,
      fadeOutMs: 60,
      offset: { x: -26, y: -92 },
      velocity: { x: 0, y: -22 },
      layer: 'back',
      follow: true,
    }),
    sprite('wind-arrow-up', {
      on: 'release',
      offset: { x: 26, y: -70 },
      velocity: { x: 330, y: -620 },
      holdMs: 360,
      repeat: { times: 5, everyMs: 90 },
    }),
    sprite('wind-flash', { on: 'release', offset: { x: 16, y: -62 } }),
    // Over the field
    sprite('wind-falcon', {
      on: 'release',
      delayMs: 20,
      holdMs: 760,
      fadeInMs: 80,
      fadeOutMs: 40,
      offset: { x: -30, y: -118 },
      velocity: { x: 300, y: -34 },
    }),
    ...[0, 1, 2, 3, 4, 5].flatMap((strike) => [
      sprite('wind-arrow-rain', {
        ...{
          on: 'strike',
          strikes: [strike],
          place: 'area',
          onGround: true,
          offset: { x: -56, y: -140 },
        },
        ...{ velocity: { x: 250, y: 620 }, holdMs: 210, repeat: { times: 4, everyMs: 28 } },
      }),
      sprite('wind-impact', {
        on: 'strike',
        strikes: [strike],
        delayMs: 150,
        place: 'area',
        onGround: true,
        offset: { x: 0, y: -6 },
        repeat: { times: 2, everyMs: 40 },
      }),
    ]),
    shake(1, 700, { on: 'release' }),
    // The dive
    sprite('wind-dive', {
      on: 'last',
      delayMs: 0,
      offset: { x: 60, y: -120 },
      velocity: { x: 420, y: 480 },
      holdMs: 200,
      fadeOutMs: 40,
      scale: 1.1,
    }),
    sprite('wind-dive', {
      on: 'release',
      delayMs: 780,
      offset: { x: -40, y: -230 },
      velocity: { x: 520, y: 560 },
      holdMs: 220,
      scale: 1.1,
    }),
    sprite('wind-burst', {
      on: 'last',
      delayMs: 60,
      offset: { x: 126, y: -24 },
      onGround: true,
      scale: 1.3,
    }),
    sprite('wind-wave', {
      on: 'last',
      delayMs: 40,
      offset: { x: 126, y: 0 },
      onGround: true,
      scale: 1.2,
    }),
    sprite('wind-wave', {
      on: 'last',
      delayMs: 180,
      offset: { x: 126, y: 0 },
      onGround: true,
      extra: true,
    }),
    sprite('wind-flash', { on: 'last', delayMs: 40, offset: { x: 126, y: -36 }, scale: 1.6 }),
    sprite('glow-wind', {
      on: 'last',
      holdMs: 380,
      fadeOutMs: 420,
      offset: { x: 126, y: -44 },
      layer: 'back',
    }),
    particles('mote-wind', 'fountain', 52, {
      ...{ on: 'last', delayMs: 50, offset: { x: 126, y: -10 }, spread: { x: 36, y: 4 } },
      ...{ speed: [120, 400], lifeMs: [700, 1400], gravity: 260 },
    }),
    flash(0xecffe4, 0.46, { on: 'last', delayMs: 40, forMs: 230 }),
    shake(6, 480, { on: 'last', delayMs: 40 }),
    // Feathers of light sail down
    particles('mote-wind', 'fall', 3, {
      ...{
        on: 'last',
        delayMs: 260,
        repeat: { times: 12, everyMs: 70 },
        offset: { x: 110, y: -130 },
      },
      ...{ spread: { x: 130, y: 20 }, speed: [30, 80], lifeMs: [1000, 1600] },
    }),
    ...windHit,
  ]),
];
