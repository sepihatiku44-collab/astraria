// What the blades of the Swiftblade, the Banneret, the Twinfang and the Duskblade leave in the air.
import { clamp, clouds, Energy, noise, smooth } from '../render/energy.mjs';
import { crown, mist, plates, sunburst, tide, wards, wisps } from './auras.mjs';
import { aura, turned } from './callings.mjs';
import { cut, explosion, impact, pillar, slash } from './effects.mjs';
import { eight, MIDDLE, ring, sigil, wave } from './index.mjs';
import { arrow, cracks } from './things.mjs';

const TAU = Math.PI * 2;
const SQUASH = 0.74;
const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const turnBy = (degrees) => {
  const way = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(way), Math.sin(way)];
  return { in: (x, y) => [x * cos + y * sin, y * cos - x * sin], cos, sin };
};

/** A cut that flies: a sickle of light with its belly ahead, and threads of wind behind it. */
const sickle = (element, angle, { radius = 30, size = 112, count = 3 } = {}) => {
  const turn = turnBy(angle);
  return cycle(count, (_, i) =>
    new Energy(size, size)
      .add((x, y) => {
        const [u, v] = turn.in(x, y);
        const high = Math.abs(v) / (radius * 1.25);
        if (high > 1) return 0;
        // The front is round, the back is flatter
        const front = radius * 0.62 * (Math.sqrt(1 - high * high) - 0.35);
        const back = front - 15 * (1 - high ** 1.6) - 0.4;
        const edge = Math.exp(-(((u - front) / 2) ** 2)) * 1.5 * (1 - high ** 3);
        if (u > front + 5) return 0;
        const inside = u > back ? ((u - back) / (front - back + 0.01)) ** 1.4 * 0.8 : 0;
        const thread = noise(v * 0.42, u * 0.05 + i * 2.1, 4);
        const tail = u <= back ? thread ** 3 * 1.9 * clamp(1 - (back - u) / 34) * (1 - high) : 0;
        return edge + inside + tail;
      })
      .toPicture(element),
  );
};

/** A wall of light that tears the ground open on its way. Origin: its foot. */
const tearing = (element, angle, { size = 132, count = 4 } = {}) => {
  const turn = turnBy(angle);
  return cycle(count, (_, i) => {
    const energy = new Energy(size, size, size / 2, size * 0.6);
    // Tongues of light stand along the crack behind the front
    for (let n = 0; n < 7; n++) {
      const back = 14 - n * 9;
      const side = Math.sin(n * 2.7 + i) * 3;
      const [x, y] = [
        back * turn.cos - side * turn.sin,
        (back * turn.sin + side * turn.cos) * SQUASH,
      ];
      const high = (46 - n * 5.6) * (0.8 + 0.2 * Math.sin(n * 1.9 + i * 2.1));
      energy.line(
        [
          [x, y],
          [x - turn.cos * 3, y - high * 0.55],
          [x - turn.cos * 9, y - high],
        ],
        4.4 - n * 0.42,
        { glow: 4, power: 1.15 - n * 0.09, taper: true },
      );
    }
    energy.add((x, y) => {
      const [u, v] = turn.in(x, y / SQUASH);
      if (u > 22 || u < -52) return 0;
      const jag = (noise(u * 0.2, i, 3) - 0.5) * 9;
      return clamp(1.3 - Math.abs(v - jag) / (3 + (u + 52) * 0.05)) * clamp((u + 52) / 40);
    });
    return energy.toPicture(element);
  });
};

/** A blade that turns so fast that it is a wheel. It looks the same from everywhere. */
const saw = (element, { radius = 19, count = 4 } = {}) => {
  const size = radius * 2 + 16;
  return cycle(count, (t) =>
    new Energy(size, size)
      .add((x, y) => {
        const far = Math.hypot(x, y) / radius;
        if (far > 1.12) return 0;
        const around = Math.atan2(y, x) / TAU - t / 3;
        // Three hooks that bend backwards
        const hook = (((around * 3 + far * 0.75) % 1) + 1) % 1;
        const rim = Math.exp(-(((far - 0.92) / 0.09) ** 2)) * (0.45 + 0.8 * (1 - hook));
        return rim + clamp(1 - hook * 1.7) * clamp(far * 2) * clamp((1.06 - far) * 5) + 0.12;
      })
      .toPicture(element),
  );
};

/** A great sword goes all the way round. Origin: the feet of whoever turns. */
export const wheel = (element, { radius = 78, thick = 40, count = 8, arms = 1 } = {}) => {
  const [width, height] = [radius * 2 + 10, Math.round((radius * 2 + 10) * SQUASH)];
  return cycle(count, (t) =>
    new Energy(width, height)
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v);
        if (far > radius + 3 || far < radius - thick * 1.2) return 0;
        const behind = ((((t - Math.atan2(v, x) / TAU) * arms) % 1) + 1) % 1;
        const wide = thick * (1 - behind) ** 0.7 + 0.5;
        const depth = (radius - far) / wide;
        if (depth > 1 || depth < -0.1) return 0;
        const streak = noise(far * 0.5, behind * 5 + t * 3, 6);
        const edge = Math.exp(-((depth / 0.16) ** 2)) * 1.4;
        return (edge + (1 - depth) * (0.15 + 1.1 * streak ** 1.5)) * (1 - behind) ** 0.8 * 1.25;
      })
      .toPicture(element),
  );
};

/** A sword as high as a tower that comes down, stands in the ground, and goes out. Origin: its point. */
const verdict = (element, { width = 118, height = 268, count = 12 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height, width / 2, height - 20);
    const fall = smooth(0, 0.2, t);
    const gone = smooth(0.55, 1, t);
    const lift = (1 - fall) * 90;
    const [blade, guard] = [150, 34];
    energy.add((x, y) => {
      const up = -y - lift;
      if (up < 0) return 0;
      const side = Math.abs(x);
      const shine = noise(x * 0.12, up * 0.03 - t * 5, 8);
      const worn = 1 - gone * (0.55 + 0.9 * noise(x * 0.16, up * 0.07, 5));
      if (worn <= 0) return 0;
      let light = 0;
      if (up < blade) {
        const wide = Math.min(15, 1 + up * 0.62);
        const off = side / wide;
        // Bright edges, a dark hollow in the middle with a line of light in it
        if (off < 1.05)
          light =
            0.55 +
            Math.exp(-(((off - 0.9) / 0.14) ** 2)) * 1.1 +
            Math.exp(-((side / 1.6) ** 2)) * 1.2 +
            shine * 0.3;
        else light = 0.5 * Math.exp(-(side - wide) / 7);
      } else if (up < blade + 11) {
        const bow = up - blade - 4 - (side / guard) ** 2 * 8;
        if (side < guard) light = clamp(1.5 - Math.abs(bow) / 4) * 1.3;
      } else if (up < blade + 46) light = clamp(1.5 - side / 3.6) * 1.1;
      else light = clamp(1.7 - Math.hypot(x, up - blade - 50) / 6) * 1.3;
      return light * worn;
    });
    return energy.toPicture(element);
  });

/** Two cuts across each other that open and fly apart. */
const crossed = (element, { size = 150, count = 7 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(size, size);
    const open = [0.5, 1, 1, 0.8, 0.55, 0.32, 0.16][Math.round(t * (count - 1))] ?? 0.2;
    energy.add((x, y) => {
      let light = 0;
      for (const side of [1, -1]) {
        const [u, v] = turnBy(side * 47).in(x, y);
        const along = Math.abs(u) / (size * 0.47);
        if (along > 1) continue;
        // A little bent, like the way of a hand
        const off = Math.abs(v - side * (along * along - 0.4) * 7);
        const wide = 7.5 * open * (1 - along ** 1.6) + 0.3;
        light = Math.max(
          light,
          clamp(1.5 - off / wide) * 1.25 + 0.4 * Math.exp(-off / (wide * 1.7)) * (1 - along),
        );
      }
      return light * (0.4 + 0.65 * open);
    });
    return energy.toPicture(element);
  });

/** Smoke that stays low and turns slowly. Origin: the middle, on the ground. */
const cloud = (element, { radius = 90, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 12, Math.round(radius * 2 * SQUASH + 30)];
  return cycle(count, (t) =>
    new Energy(width, height, width / 2, height / 2 + 8)
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v) / radius;
        if (far > 1.05) return 0;
        const turn = Math.atan2(v, x) + 1.4 * (1 - far);
        // The place in the clouds goes round a circle, so the loop has no seam
        const [cx, cy] = [Math.cos(t * TAU) * 0.7, Math.sin(t * TAU) * 0.7];
        const puff = clouds(Math.cos(turn) * far * 4 + cx + 9, Math.sin(turn) * far * 4 + cy + 9);
        const rim = Math.exp(-(((far - 0.9) / 0.06) ** 2)) * 0.35;
        return (smooth(0.36, 0.72, puff) * 1.05 + 0.13) * (1 - smooth(0.72, 1.03, far)) + rim;
      })
      .toPicture(element, { dither: 1.3 }),
  );
};

/** The moon is covered, and only its edge is left. Origin: the middle. */
const eclipse = (element, { size = 150, count = 10 } = {}) =>
  frames(count, (t) =>
    new Energy(size, size)
      .add((x, y) => {
        const far = Math.hypot(x, y);
        const radius = size * 0.29;
        const open = smooth(0, 0.3, t) * (1 - smooth(0.7, 1, t));
        const ray = noise((Math.atan2(y, x) / TAU + 1) * 26, t * 2, 3);
        if (far < radius - 2) return 0.17 * open * clamp((radius - far) / 6);
        const out = far - radius;
        const inside = clamp((size / 2 - 3 - far) / 14);
        return (
          (Math.exp(-((out / 2.4) ** 2)) * 1.7 + Math.exp(-out / (4 + ray * 16)) * 0.9) *
          (open * inside)
        );
      })
      .toPicture(element, { cut: 0.13 }),
  );

/** A swallow of light, seen from above: wings like a sickle, and a tail with two points. */
const swallow = (element, angle, { size = 64, count = 4 } = {}) => {
  const turn = turnBy(angle);
  return cycle(count, (t) => {
    const beat = 0.5 + 0.5 * Math.sin(t * TAU);
    const span = 27 - beat * 5;
    return new Energy(size, size)
      .add((x, y) => {
        const [u, v] = turn.in(x, y);
        const side = Math.abs(v);
        // The front of a wing runs a little ahead, and then far back to its tip
        const out = side / span;
        const front = 6 + 5 * out - (17 + beat * 6) * out * out;
        const deep = 9.5 * (1 - out) ** 0.8;
        const wing =
          out < 1 && u < front && u > front - deep ? 0.75 + 0.6 * (1 - (front - u) / deep) : 0;
        const body = clamp(1.6 - Math.hypot((u - 2) / 11, v / 3.2)) * 1.3;
        const back = -u - 6;
        const prong = 0.4 + back * 0.36;
        const tail = back > 0 && back < 16 && Math.abs(side - prong) < 1.9 - back * 0.09 ? 0.95 : 0;
        return Math.max(wing, body > 0.75 ? body : 0, tail) * 0.66;
      })
      .toPicture(element, { dither: 0.3 });
  });
};

export const sweep = (element, a, [from, to], { radius, thick, size, seed, count = 5 }) =>
  slash(element, {
    ...{ from: a + from, to: a + to, squeeze: SQUASH },
    ...{ radius, thick, size, count, seed },
  });

export const buildBladeVfx = () => ({
  // Swiftblade
  ...eight('reed-cut', 26, (a) => sweep('sky', a, [78, -84], { radius: 54, thick: 14, size: 120 })),
  ...eight('swallow-a', 26, (a) =>
    sweep('sky', a, [96, -96], { radius: 72, thick: 24, size: 156, count: 6 }),
  ),
  ...eight('swallow-b', 26, (a) =>
    sweep('sky', a, [-96, 96], { radius: 66, thick: 20, size: 144, count: 6, seed: 7 }),
  ),
  ...eight('swallow-wave', 22, (a) => wave('sky', a, { reach: 84, size: 190, count: 6 })),
  ...turned('shot-crosswind', 14, (a) => sickle('sky', a)),
  ...eight('swallow-bird', 14, (a) => swallow('sky', a)),
  ...Object.fromEntries(
    [12, 58, 104, 150].map((angle, n) => [
      `wing-cut-${n}`,
      [cut('sky', angle, { length: 168, thick: 4.6, count: 6 }), 26, MIDDLE],
    ]),
  ),
  'sky-ring': [ring('sky', { width: 212, count: 8 }), 22, MIDDLE],
  'sky-sigil': [sigil('sky', { radius: 78 }), 24, MIDDLE],
  'sky-spark': [impact('sky', { size: 66, count: 5, seed: 6, rays: 7 }), 24, MIDDLE],
  ...aura('still-water', {
    ground: tide('sky', { radius: 42 }),
    back: wisps('sky', 'back', { count: 16, many: 4 }),
    front: wisps('sky', 'front', { count: 16, many: 4 }),
    wide: [0.5, 84 / 104],
  }),
  // Banneret
  ...eight('broad-swing', 22, (a) =>
    sweep('gold', a, [104, -104], { radius: 74, thick: 40, size: 160, count: 6, seed: 12 }),
  ),
  ...turned('shot-oath-cleave', 14, (a) => tearing('gold', a)),
  millwheel: [wheel('gold'), 26, MIDDLE],
  'gate-burst': [explosion('gold', { size: 176, count: 10, seed: 21 }), 22, [0.5, 0.6]],
  'gate-ring': [ring('gold', { width: 236, count: 9 }), 22, MIDDLE],
  'oath-cracks': [cracks('gold', { width: 220, height: 100, count: 9, seed: 14 }), 8, [0.5, 0.42]],
  'oath-sigil': [sigil('gold', { radius: 62 }), 20, MIDDLE],
  'verdict-sword': [verdict('gold'), 17, [0.5, 248 / 268]],
  ...eight('verdict-wave', 18, (a) => wave('gold', a, { reach: 142, size: 312, count: 7 })),
  ...aura('unbowed', {
    ground: sunburst('fang', { radius: 46 }),
    back: plates('gold', 'back'),
    front: plates('gold', 'front'),
    wide: [0.5, 78 / 96],
  }),
  // Twinfang
  ...eight('fang-a', 28, (a) =>
    sweep('fang', a, [74, -70], { radius: 48, thick: 17, size: 108, seed: 3 }),
  ),
  ...eight('fang-b', 28, (a) =>
    sweep('fang', a, [-74, 70], { radius: 48, thick: 17, size: 108, seed: 5 }),
  ),
  'cross-rend': [crossed('fang'), 20, MIDDLE],
  'shot-whirling-fangs': [saw('fang'), 22, MIDDLE],
  'ember-wheel': [wheel('fang', { radius: 74, thick: 30, count: 6, arms: 2 }), 28, MIDDLE],
  'fang-ring': [ring('fang', { width: 180, count: 8 }), 22, MIDDLE],
  'fang-spark': [impact('fang', { size: 66, count: 5, seed: 9, rays: 8 }), 24, MIDDLE],
  'fang-burst': [explosion('fang', { size: 184, count: 10, seed: 17 }), 22, [0.5, 0.6]],
  ...aura('wild-tempo', {
    ground: tide('fang', { radius: 42 }),
    back: crown('fang', 'back', { tongues: 12 }),
    front: crown('fang', 'front', { tongues: 12 }),
    wide: [0.5, 78 / 96],
  }),
  // Duskblade
  ...eight('quiet-cut', 28, (a) =>
    sweep('gloom', a, [70, -78], { radius: 46, thick: 13, size: 104, seed: 8 }),
  ),
  ...turned('shot-thrown-thorns', 12, (a) => arrow('gloom', a, { long: 30, count: 2 })),
  'smoke-puff': [explosion('gloom', { size: 124, count: 9, seed: 31, flat: 1.1 }), 18, [0.5, 0.6]],
  'gloom-ring': [ring('gloom', { width: 200, count: 8 }), 20, MIDDLE],
  'gloom-spark': [impact('gloom', { size: 84, count: 6, seed: 13, rays: 8 }), 24, MIDDLE],
  'mist-field': [cloud('gloom'), 8, [0.5, (Math.round(180 * SQUASH + 30) / 2 + 8) / 163]],
  'dusk-moon': [eclipse('gloom'), 15, MIDDLE],
  ...eight('last-cut', 17, (a) => cut('gloom', a + 28, { length: 236, thick: 8, count: 7 })),
  'gloom-pillar': [pillar('gloom', { width: 74, height: 150, count: 9 }), 18, [0.5, 128 / 150]],
  ...aura('veil-of-dusk', {
    ground: wards('gloom', { radius: 42, points: 9, skip: 4, count: 10 }),
    back: mist('gloom', 'back', { seed: 33 }),
    front: mist('gloom', 'front', { seed: 33 }),
    wide: [0.5, 84 / 104],
  }),
});
