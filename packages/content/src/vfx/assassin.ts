import { casting, defineVfx, dim, flash, ghosts, particles, shake, sprite, vanish } from './define';

const CHEST = { x: 4, y: -32 };
const PINK = 0xff70b0;
const VIOLET = 0xa85cf8;
const cutHit = [
  sprite('petal-impact', { on: 'hit', place: 'hit' }),
  particles('mote-petal', 'burst', 4, {
    on: 'hit',
    place: 'hit',
    gravity: 140,
    lifeMs: [350, 700],
  }),
];
const fang = (id: string, arcs: [string, number][]) =>
  defineVfx(id, [
    ...arcs.map(([arc, delayMs]) =>
      sprite(arc, { on: 'release', delayMs, offset: CHEST, follow: true }),
    ),
    particles('mote-petal', 'ahead', 3, { on: 'release', offset: { x: 30, y: -30 }, gravity: 60 }),
    ...cutHit,
  ]);

export const assassinVfx = [
  fang('assassin-fang-1', [['petal-arc-1', 0]]),
  fang('assassin-fang-2', [['petal-arc-2', 0]]),
  fang('assassin-fang-3', [
    ['petal-arc-3', 0],
    ['petal-arc-4', 50],
  ]),

  defineVfx('twin-fang', [
    dim(0x1c0828, 0.35, { forMs: 620 }),
    ...casting(
      { circle: 'petal-circle', aura: 'petal-aura', light: 'glow-petal', mote: 'mote-petal' },
      210,
    ),
    sprite('petal-wave', { on: 'release', onGround: true, scale: 0.5 }),
    ghosts(PINK, 8, 40, { on: 'release' }),
    sprite('petal-arc-3', {
      on: 'strike',
      strikes: [0, 2],
      offset: { x: 12, y: -32 },
      follow: true,
    }),
    sprite('petal-arc-4', {
      on: 'strike',
      strikes: [1, 3],
      offset: { x: 12, y: -32 },
      follow: true,
    }),
    sprite('petal-cut-d', { on: 'release', delayMs: 60, offset: { x: 60, y: -30 } }),
    particles('mote-petal', 'burst', 5, {
      ...{ on: 'strike', offset: { x: 0, y: -30 }, spread: { x: 16, y: 20 }, speed: [30, 120] },
      ...{ lifeMs: [500, 900], gravity: 40 },
    }),
    sprite('petal-cut-a', { on: 'last', offset: { x: -20, y: -30 } }),
    sprite('petal-cut-b', { on: 'last', delayMs: 40, offset: { x: -20, y: -30 } }),
    flash(0xffe0f0, 0.16, { on: 'last', forMs: 110 }),
    shake(3, 180, { on: 'last' }),
    ...cutHit,
  ]),

  // Nobody can see her. Only the cuts, and then they bloom
  defineVfx('petal-waltz', [
    dim(0x1a0626, 0.7, { forMs: 2050 }),
    ...casting(
      { circle: 'petal-circle', aura: 'petal-aura', light: 'glow-petal', mote: 'mote-petal' },
      880,
    ),
    particles('mote-petal', 'fall', 3, {
      ...{ delayMs: 200, repeat: { times: 26, everyMs: 60 }, offset: { x: 0, y: -170 } },
      ...{ spread: { x: 210, y: 20 }, speed: [50, 110], lifeMs: [1300, 2000] },
    }),
    flash(0xffe0f0, 0.25, { on: 'release', forMs: 120 }),
    vanish(860, { on: 'release' }),
    ghosts(PINK, 3, 30, { on: 'release' }),
    sprite('petal-impact', { on: 'release', offset: { x: 0, y: -30 }, scale: 1.4 }),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((strike) =>
      sprite(['petal-cut-a', 'petal-cut-b', 'petal-cut-c', 'petal-cut-d', 'petal-cut-e'], {
        ...{ on: 'strike', strikes: [strike], repeat: { times: 2, everyMs: 45 } },
        ...{ offset: { x: strike % 2 ? 62 : -62, y: -66 }, spread: { x: 70, y: 44 } },
      }),
    ),
    sprite(['petal-arc-3', 'petal-arc-4'], {
      ...{
        on: 'strike',
        strikes: [1, 3, 5, 7],
        offset: { x: 0, y: -60 },
        spread: { x: 130, y: 40 },
      },
      ...{ scale: 1.2, extra: true },
    }),
    particles('mote-petal', 'burst', 6, {
      ...{ on: 'strike', offset: { x: 0, y: -60 }, spread: { x: 110, y: 40 }, speed: [40, 170] },
      ...{ lifeMs: [500, 1000], gravity: 40 },
    }),
    // One long breath, all cuts at once, then the bloom
    sprite('petal-cut-d', { on: 'last', delayMs: 0, offset: { x: 0, y: -58 }, scale: 1.5 }),
    sprite('petal-cut-a', { on: 'last', offset: { x: 0, y: -58 }, scale: 1.3 }),
    sprite('petal-cut-b', { on: 'last', offset: { x: 0, y: -58 }, scale: 1.3 }),
    sprite('petal-burst', {
      on: 'last',
      delayMs: 40,
      offset: { x: 86, y: -30 },
      onGround: true,
      alpha: 0.6,
    }),
    sprite('petal-burst', {
      on: 'last',
      delayMs: 70,
      offset: { x: -86, y: -30 },
      onGround: true,
      alpha: 0.6,
    }),
    sprite('petal-burst', {
      on: 'last',
      delayMs: 10,
      offset: { x: 0, y: -40 },
      scale: 1.25,
      layer: 'back',
      blend: 'normal',
    }),
    sprite('petal-wave', { on: 'last', onGround: true, scale: 1.2 }),
    sprite('glow-petal', {
      on: 'last',
      holdMs: 380,
      fadeOutMs: 460,
      offset: { x: 0, y: -50 },
      layer: 'back',
    }),
    particles('mote-petal', 'burst', 56, {
      ...{ on: 'last', offset: { x: 0, y: -54 }, spread: { x: 50, y: 20 } },
      ...{ speed: [90, 360], lifeMs: [900, 1700], gravity: 90 },
    }),
    ghosts(VIOLET, 5, 60, { on: 'last' }),
    flash(0xffeaf6, 0.5, { on: 'last', forMs: 240 }),
    shake(6, 460, { on: 'last' }),
    particles('mote-petal', 'fall', 3, {
      ...{
        on: 'last',
        delayMs: 300,
        repeat: { times: 12, everyMs: 70 },
        offset: { x: 0, y: -140 },
      },
      ...{ spread: { x: 170, y: 20 }, speed: [40, 90], lifeMs: [1000, 1600] },
    }),
    ...cutHit,
  ]),
];
