// What the Acolyte, the Scout and the Apprentice send out: bolts, arrows, thorns, stars.
import { clamp, Energy, lerp, noise, seeded, smooth } from '../render/energy.mjs';
import { material, Painter } from '../render/paint.mjs';
import { crown, sunburst, wards, wings } from './auras.mjs';
import { crackle, explosion, flames, impact, pillar, rays } from './effects.mjs';
import { MIDDLE, ring, sigil } from './index.mjs';
import { arrow, cracks, crystals, falcon, fallingStar, lotus } from './things.mjs';

const TAU = Math.PI * 2;
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const SQUASH = 0.74;
/** What flies is drawn in so many directions, because a turned pixel picture gets rough. */
const SHOT_TURNS = 16;
export const turned = (name, rate, draw) =>
  Object.fromEntries(
    Array.from({ length: SHOT_TURNS }, (_, n) => [
      `${name}-${n}`,
      [draw((n * 360) / SHOT_TURNS), rate, MIDDLE],
    ]),
  );

/** A ball of energy with a tail. angle: the way it flies. Origin: the ball. */
export const bolt = (
  element,
  angle,
  { ball = 4, tail = 24, count = 3, seed = 2, star = false } = {},
) => {
  const way = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(way), Math.sin(way)];
  const size = Math.ceil((tail + ball * 2) * 2);
  return cycle(count, (_, i) => {
    const energy = new Energy(size, size);
    energy.add((x, y) => {
      const [u, v] = [x * cos + y * sin, y * cos - x * sin];
      const far = Math.hypot(u, v);
      const heart = clamp(1.75 - far / ball) + 0.3 * Math.exp(-far / ball);
      const back = -u / tail;
      if (back < 0 || back > 1) return heart;
      const wave = (noise(u * 0.18 + i * 3, v * 0.3, seed) - 0.5) * ball * 1.8;
      const wide = ball * 1.15 * (1 - back) + 0.3;
      return heart + clamp(1.1 - Math.abs(v + wave * back) / wide) * (1 - back) * 0.95;
    });
    if (star)
      for (let n = 0; n < 4; n++) {
        const a = (n / 4) * Math.PI + (i / count) * (Math.PI / 4);
        const at = (far) => [Math.cos(a) * far, Math.sin(a) * far];
        const long = ball * (n % 2 ? 1.6 : 2.5);
        energy.line([at(-long), at(0), at(long)], 0.9, { glow: 1.4, power: 1.1, taper: true });
      }
    return energy.toPicture(element);
  });
};

const vine = material('12302a 1c5038 2e7c44 58a854 9cd470 dcf4a0', { ambient: 0.34 });
const rose = material('5c1434 98284e dc4870 ff80a0 ffc0cc fff0f0', { ambient: 0.4 });

/** Thorns that break out of the ground, hold on, and wither. Origin: the ground, in the middle. */
export const thorns = (
  seed,
  { width = 156, height = 120, count = 12, stems = 11, reach = 54, tall = 40, roses = true } = {},
) => {
  const random = seeded(seed * 23 + 5);
  const list = Array.from({ length: stems }, (_, n) => {
    const a = (n / stems) * TAU + random() * 0.3;
    const far = reach * (n % 3 === 0 ? 0.35 : 0.72 + random() * 0.24);
    return {
      foot: [Math.cos(a) * far, Math.sin(a) * far * SQUASH],
      long: tall * (0.65 + random() * 0.45),
      bend: (random() < 0.5 ? -1 : 1) * (7 + random() * 8),
      late: random() * 0.12,
      flower: roses && n % 2 === 0,
    };
  }).sort((a, b) => a.foot[1] - b.foot[1]);
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const painter = new Painter(width, height, width / 2, height * 0.64);
    const gone = smooth(0.8, 1, t);
    for (const { foot, long, bend, late, flower } of list) {
      const grown = smooth(late, late + 0.18, t + 0.1) * (1 - gone);
      if (grown < 0.08) continue;
      const sway = Math.sin(t * 14 + foot[0]) * 1.4;
      const at = (up) => [
        foot[0] + Math.sin(up * 2.6) * bend * grown + sway * up,
        foot[1] - up * long * grown,
      ];
      painter.strand(
        [at(0), at(0.3), at(0.6), at(1)],
        [3.2 * grown, 2.6 * grown, 1.9 * grown, 0.5],
        vine,
      );
      for (const [up, side] of [
        [0.25, 1],
        [0.45, -1],
        [0.65, 1],
      ]) {
        const [x, y] = at(up);
        painter.strand(
          [
            [x, y],
            [x + side * 5.4 * grown, y - 2.6 * grown],
          ],
          [1.5 * grown, 0.4],
          vine,
        );
      }
      if (!flower || grown < 0.7) continue;
      const [x, y] = at(0.96);
      painter.oval([x, y], 3.8, 3.4, 0, rose);
      painter.oval([x + 0.4, y - 0.8], 1.9, 1.6, 0, rose, { shadow: false, light: () => 0.35 });
    }
    return painter.outline(0.4);
  });
};

/** A net of vines around the feet of somebody who cannot leave. Origin: the feet. */
const hold = (count = 6) =>
  cycle(count, (t) => {
    const painter = new Painter(52, 34, 26, 22);
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * TAU + 0.3;
      const foot = [Math.cos(a) * 17, Math.sin(a) * 8];
      const top = [Math.cos(a) * 10, foot[1] - 12 - Math.sin(t * TAU + n) * 1.6];
      painter.strand([foot, [foot[0] * 1.12, foot[1] - 7], top], [2.4, 2, 0.5], vine);
    }
    return painter.outline(0.4);
  });
/** Frost that clings to the feet of somebody who can only walk slowly. */
const chill = (count = 8) =>
  cycle(count, (t) =>
    new Energy(56, 34, 28, 20)
      .add((x, y) => {
        const far = Math.hypot(x, y / 0.55);
        const flake = noise(Math.atan2(y, x) * 5 + Math.cos(t * TAU), far * 0.2, 7);
        return clamp(1 - Math.abs(far - 18) / 7) * (0.35 + 1.1 * flake);
      })
      .toPicture('frost'),
  );

/** Five-pointed stars that circle somebody. side: the half behind the body, or before it. */
const starVeil = (element, side, { count = 16, many = 6 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(112, 104, 56, 84);
    for (let n = 0; n < many; n++) {
      const a = ((n + t) / many) * TAU;
      const near = Math.sin(a);
      if (near >= 0 !== (side === 'front')) continue;
      const high = -20 - (n % 3) * 17;
      const [cx, cy] = [Math.cos(a) * 34, high + near * 11];
      const size = 4.6 + near * 1.4;
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * TAU - Math.PI / 2 + t * 2;
        energy.line(
          [
            [cx, cy],
            [cx + Math.cos(b) * size, cy + Math.sin(b) * size],
          ],
          1.3,
          { glow: 1.3, power: 1.05, taper: true },
        );
      }
      // The way it came
      const tail = Array.from({ length: 5 }, (_, k) => {
        const b = a - k * 0.11;
        return [Math.cos(b) * 34, high + Math.sin(b) * 11];
      });
      energy.line(tail, 0.8, { glow: 1.6, power: 0.6, taper: true });
    }
    return energy.toPicture(element);
  });

/** Snow that is thrown outwards low over the ground. */
const flurry = (element, { width = 230, count = 9 } = {}) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const reach = lerp(20, width / 2 - 12, 1 - (1 - t) ** 2);
    return new Energy(width, Math.round(width * SQUASH))
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v);
        if (far > reach + 6) return 0;
        const cloud = noise(x * 0.07, v * 0.07 - t * 2, 11);
        const edge = Math.exp(-(((far - reach) / 9) ** 2)) * 1.1;
        const inside = clamp(far / reach) ** 3 * cloud ** 2 * 1.6;
        return (edge * (0.5 + cloud) + inside) * (1 - smooth(0.45, 1, t));
      })
      .toPicture(element);
  });

export const aura = (id, { ground, back, front, wide, extra }) => ({
  [`aura-${id}-ground`]: [ground, 10, MIDDLE],
  [`aura-${id}-back`]: [back, 12, wide],
  [`aura-${id}-front`]: [front, 12, wide],
  ...(extra ? { [`aura-${id}-wings`]: [extra, 9, [0.5, 84 / 104]] } : {}),
});

export const buildCallingVfx = () => ({
  // Acolyte
  ...turned('shot-glimmer', 14, (a) => bolt('dawn', a, { ball: 3.6, tail: 20 })),
  ...turned('shot-lumen-bolt', 14, (a) => bolt('bloom', a, { ball: 8, tail: 44, star: true })),
  'lumen-bolt-burst': [explosion('bloom', { size: 136, count: 9 }), 22, [0.5, 0.6]],
  'bloom-ring': [ring('bloom', { width: 220, count: 9 }), 20, MIDDLE],
  'bloom-lotus': [lotus('bloom', { width: 210, height: 118, count: 14 }), 13, [0.5, 104 / 118]],
  'bloom-sigil': [sigil('bloom', { radius: 48 }), 24, MIDDLE],
  'heal-light': [pillar('bloom', { width: 60, height: 96, count: 9 }), 16, [0.5, 74 / 96]],
  'thorn-roses': [thorns(4), 7, [0.5, 0.64]],
  'sanctuary-ground': [wards('gold', { radius: 84, points: 12, skip: 5, count: 10 }), 9, MIDDLE],
  'sanctuary-pulse': [ring('gold', { width: 184, count: 8 }), 18, MIDDLE],
  'dawn-sigil': [sigil('gold', { radius: 76 }), 22, MIDDLE],
  'dawn-pillar': [pillar('dawn', { width: 96, height: 236, count: 12 }), 19, [0.5, 214 / 236]],
  'dawn-cracks': [cracks('gold', { width: 170, height: 78, count: 8 }), 8, [0.5, 0.42]],
  // Scout
  ...turned('shot-quick-shot', 12, (a) => arrow('wind', a, { long: 28, count: 2 })),
  ...turned('shot-feather-fan', 12, (a) => arrow('gold', a, { long: 34, count: 2 })),
  ...turned('shot-piercing-shot', 14, (a) => arrow('wind', a, { long: 82, count: 3 })),
  'wind-burst': [impact('wind', { size: 104, count: 6, seed: 4, rays: 12 }), 22, MIDDLE],
  'wind-ring': [ring('wind', { width: 176, count: 8 }), 20, MIDDLE],
  'trap-waits': [wards('wind', { radius: 20, points: 6, skip: 2, count: 8 }), 8, MIDDLE],
  'trap-vines': [
    thorns(9, { width: 124, height: 100, count: 10, reach: 38, tall: 34, roses: false }),
    8,
    [0.5, 0.64],
  ],
  'falcon-up': [falcon('wind', { width: 150, height: 164 }), 14, [0.52, 0.56]],
  'falcon-dive': [
    falcon('wind', { width: 170, height: 186, pitch: 0.9, dive: true }),
    16,
    [0.52, 0.56],
  ],
  'rain-arrow': [arrow('wind', 78, { long: 52, count: 2 }), 12, MIDDLE],
  'rain-mark': [sigil('wind', { radius: 74 }), 20, MIDDLE],
  ...aura('falcon-eye', {
    ground: sunburst('wind'),
    back: crown('wind', 'back'),
    front: crown('wind', 'front'),
    wide: [0.5, 78 / 96],
    extra: wings('wind'),
  }),
  // Apprentice
  ...turned('shot-star-dart', 14, (a) => bolt('arcane', a, { ball: 3.8, tail: 22, star: true })),
  ...turned('shot-ember-orb', 14, (a) => bolt('fire', a, { ball: 9, tail: 42, seed: 6 })),
  'ember-burst': [explosion('fire', { size: 188, count: 12 }), 22, [0.5, 0.6]],
  'ember-ring': [ring('fire', { width: 160, count: 8 }), 22, MIDDLE],
  'ember-sigil': [sigil('fire', { radius: 40 }), 24, MIDDLE],
  'ember-flames': [flames('fire', { width: 72, height: 64 }), 12, [0.5, 58 / 64]],
  'ember-cracks': [cracks('fire', { width: 190, height: 88, count: 8 }), 7, [0.5, 0.42]],
  'arc-impact': [impact('storm', { size: 92, count: 6, seed: 3, rays: 10 }), 22, MIDDLE],
  'arc-crackle': [crackle('storm', 5, { size: 72, count: 6 }), 18, MIDDLE],
  'arc-sigil': [sigil('storm', { radius: 40 }), 24, MIDDLE],
  'frost-crystals-0': [
    crystals(2, { width: 74, height: 62, count: 10, spikes: 5 }),
    12,
    [0.5, 54 / 62],
  ],
  'frost-crystals-1': [
    crystals(5, { width: 60, height: 48, count: 10, spikes: 4 }),
    12,
    [0.5, 40 / 48],
  ],
  'frost-flurry': [flurry('frost'), 20, MIDDLE],
  'frost-sigil': [sigil('frost', { radius: 48 }), 24, MIDDLE],
  'star-sigil': [sigil('arcane', { radius: 86 }), 18, MIDDLE],
  'star-ring': [ring('arcane', { width: 240, count: 10 }), 22, MIDDLE],
  'star-fall': [
    fallingStar('fire', { size: 190, count: 6, radius: 22 }),
    16,
    [156 / 190, 156 / 190],
  ],
  'star-burst': [explosion('fire', { size: 236, count: 12, seed: 11, flat: 1.1 }), 20, [0.5, 0.6]],
  'star-rays': [rays('arcane', { size: 140, count: 8, points: 12 }), 16, MIDDLE],
  ...aura('star-veil', {
    ground: wards('gold', { radius: 42, points: 5, skip: 2, count: 12 }),
    back: starVeil('gold', 'back'),
    front: starVeil('gold', 'front'),
    wide: [0.5, 84 / 104],
  }),
  // On everybody who is held or slowed
  'hold-vines': [hold(), 7, [0.5, 22 / 34]],
  'hold-frost': [chill(), 9, [0.5, 20 / 34]],
});
