import { casting, defineVfx, dim, flash, ghosts, particles, shake, sprite } from './define';

const CHEST = { x: 6, y: -32 };
const BLUE = 0x3cb0ff;
const hitSparks = [
  sprite('storm-impact', { on: 'hit', place: 'hit' }),
  particles(['mote-storm', 'mote-gold'], 'ahead', 6, { on: 'hit', place: 'hit', gravity: 380 }),
];

const slash = (id: string, arc: string) =>
  defineVfx(id, [sprite(arc, { on: 'release', offset: CHEST, follow: true }), ...hitSparks]);

export const warriorVfx = [
  slash('warrior-slash-1', 'warrior-arc-1'),
  slash('warrior-slash-2', 'warrior-arc-2'),
  defineVfx('warrior-slash-3', [
    sprite('warrior-arc-3', { on: 'release', offset: { x: 10, y: -36 }, follow: true }),
    sprite('gold-wave', {
      on: 'release',
      delayMs: 40,
      offset: { x: 44, y: 0 },
      onGround: true,
      scale: 0.5,
    }),
    particles(['mote-gold', 'mote-storm'], 'fountain', 12, {
      ...{ on: 'release', delayMs: 40, offset: { x: 52, y: -4 }, gravity: 420, speed: [90, 230] },
    }),
    ...hitSparks,
  ]),

  defineVfx('cleave', [
    dim(0x0b1030, 0.45, { forMs: 900 }),
    ...casting(
      { circle: 'gold-circle', aura: 'gold-aura', light: 'glow-gold', mote: 'mote-gold' },
      340,
    ),
    // One ring of light for every turn, first blue, then gold
    sprite('warrior-whirl-a', {
      on: 'strike',
      strikes: [0, 1, 2],
      offset: { x: 0, y: -28 },
      follow: true,
    }),
    sprite('warrior-whirl-b', {
      on: 'strike',
      strikes: [0, 1, 2],
      delayMs: 50,
      offset: { x: 0, y: -34 },
      follow: true,
    }),
    sprite('storm-crackle', {
      on: 'release',
      holdMs: 420,
      follow: true,
      offset: { x: 0, y: -30 },
      extra: true,
    }),
    ghosts(BLUE, 7, 55, { on: 'release' }),
    particles('mote-storm', 'burst', 5, {
      ...{ on: 'strike', strikes: [0, 1, 2], offset: { x: 0, y: -28 }, spread: { x: 60, y: 14 } },
      ...{ speed: [80, 190], gravity: 160 },
    }),
    // The pillar at the end
    sprite('gold-pillar', { on: 'last', offset: { x: 40, y: 0 }, onGround: true }),
    sprite('storm-wave', { on: 'last', offset: { x: 34, y: 0 }, onGround: true }),
    sprite('gold-wave', {
      on: 'last',
      delayMs: 70,
      offset: { x: 34, y: 0 },
      onGround: true,
      extra: true,
    }),
    sprite('storm-cracks', {
      on: 'last',
      offset: { x: 34, y: 0 },
      onGround: true,
      layer: 'ground',
    }),
    sprite('warrior-arc-3', { on: 'last', offset: { x: 10, y: -36 } }),
    particles(['mote-gold', 'mote-storm'], 'fountain', 30, {
      ...{ on: 'last', offset: { x: 40, y: -6 }, spread: { x: 22, y: 2 } },
      ...{ speed: [110, 340], lifeMs: [500, 950], gravity: 420 },
    }),
    flash(0xdff4ff, 0.32, { on: 'last' }),
    shake(4, 340, { on: 'last' }),
    ...hitSparks,
  ]),

  // Storm clouds gather, three bolts fall, then the Vanguard comes down with the biggest one
  defineVfx('stormfall', [
    dim(0x070a26, 0.68, { forMs: 2050 }),
    ...casting(
      { circle: 'storm-circle', aura: 'storm-aura', light: 'glow-storm', mote: 'mote-storm' },
      980,
    ),
    sprite('storm-crackle', { delayMs: 260, holdMs: 760, follow: true, offset: { x: 0, y: -34 } }),
    sprite('storm-crackle', {
      delayMs: 420,
      holdMs: 600,
      follow: true,
      offset: { x: 0, y: -84 },
      scale: 0.8,
      extra: true,
    }),
    // The storm answers: a bolt strikes the raised sword
    sprite('storm-bolt-c', { delayMs: 560, offset: { x: 2, y: -92 } }),
    sprite('storm-impact', { delayMs: 560, offset: { x: 2, y: -92 }, scale: 1.4 }),
    shake(2, 160, { delayMs: 560 }),
    sprite('storm-bolt-a', { delayMs: 800, offset: { x: 2, y: -92 } }),
    particles('mote-storm', 'burst', 16, {
      delayMs: 800,
      offset: { x: 2, y: -92 },
      speed: [60, 220],
      gravity: 220,
    }),

    // Three bolts, somewhere in the area
    sprite(['storm-bolt-a', 'storm-bolt-b', 'storm-bolt-c'], {
      ...{ on: 'strike', strikes: [0, 1, 2], place: 'area', onGround: true },
      repeat: { times: 2, everyMs: 60 },
    }),
    sprite(['storm-bolt-b', 'storm-bolt-c'], {
      ...{
        on: 'strike',
        strikes: [0, 1, 2],
        place: 'area',
        onGround: true,
        delayMs: 90,
        extra: true,
      },
    }),
    shake(2, 110, { on: 'strike', strikes: [0, 1, 2] }),
    ghosts(BLUE, 9, 45, { on: 'release', delayMs: 160 }),
    particles('mote-storm', 'gather', 3, {
      ...{
        on: 'release',
        repeat: { times: 9, everyMs: 40 },
        follow: true,
        offset: { x: 0, y: -86 },
      },
      ...{ speed: [160, 280], lifeMs: [240, 400] },
    }),

    // The verdict. The light is behind the Vanguard, who stands dark in front of it
    sprite('storm-pillar', {
      ...{ on: 'last', offset: { x: 22, y: 0 }, onGround: true, scale: 1.15 },
      layer: 'back',
    }),
    sprite('storm-bolt-a', { on: 'last', offset: { x: -78, y: 0 }, onGround: true }),
    sprite('storm-bolt-b', { on: 'last', delayMs: 50, offset: { x: 118, y: 0 }, onGround: true }),
    sprite('storm-bolt-c', {
      on: 'last',
      delayMs: 130,
      offset: { x: -128, y: 0 },
      onGround: true,
      extra: true,
    }),
    sprite('storm-bolt-a', {
      on: 'last',
      delayMs: 170,
      offset: { x: 160, y: 0 },
      onGround: true,
      extra: true,
    }),
    sprite('storm-wave', {
      ...{ on: 'last', offset: { x: 22, y: 0 }, onGround: true, scale: 1.2 },
      layer: 'back',
    }),
    sprite('storm-wave', {
      on: 'last',
      delayMs: 150,
      offset: { x: 22, y: 0 },
      onGround: true,
      scale: 1.2,
      extra: true,
    }),
    sprite('storm-cracks', {
      on: 'last',
      offset: { x: 22, y: 0 },
      onGround: true,
      layer: 'ground',
      scale: 1.4,
    }),
    sprite('gold-pillar', {
      on: 'last',
      layer: 'back',
      delayMs: 60,
      offset: { x: 22, y: 0 },
      onGround: true,
      extra: true,
    }),
    particles(['mote-storm', 'mote-gold'], 'fountain', 48, {
      ...{ on: 'last', offset: { x: 22, y: -6 }, spread: { x: 34, y: 2 } },
      ...{ speed: [140, 430], lifeMs: [600, 1200], gravity: 420 },
    }),
    flash(0xe6f6ff, 0.55, { on: 'last', forMs: 240 }),
    shake(6, 520, { on: 'last' }),

    // What is left: small lightning on the ground, lights that rise
    sprite('storm-crackle', {
      ...{ on: 'last', delayMs: 320, place: 'area', onGround: true, offset: { x: 0, y: -18 } },
      ...{ repeat: { times: 7, everyMs: 90 }, scale: 0.6 },
    }),
    particles('mote-storm', 'rise', 3, {
      ...{ on: 'last', delayMs: 260, repeat: { times: 12, everyMs: 60 }, offset: { x: 20, y: 0 } },
      ...{ spread: { x: 130, y: 6 }, speed: [30, 100], lifeMs: [500, 1000] },
    }),
    ...hitSparks,
  ]),
];
