// Effects with a shape of their own: ice, a falling star, a spirit bird, a lotus, petals.
import {
  clamp,
  clouds,
  ELEMENTS,
  Energy,
  jagged,
  lerp,
  noise,
  seeded,
  smooth,
} from '../render/energy.mjs';
import { material, Painter } from '../render/paint.mjs';
import { Picture } from '../render/picture.mjs';

const TAU = Math.PI * 2;
const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const turn = (angle) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return (u, v) => [u * cos - v * sin, u * sin + v * cos];
};

const ice = material('0c2f6a 1f66ad 4aa6dc 8fdcf6 d4f6ff ffffff', { shine: 0.8, ambient: 0.3 });

/** Ice that shoots out of the ground, stands, and breaks. Origin: the ground. */
export const crystals = (
  seed,
  { width = 110, height = 104, count = 9, spikes = 7, side = 0 } = {},
) => {
  const random = seeded(seed * 19 + 3);
  const list = Array.from({ length: spikes }, (_, n) => {
    const place = spikes === 1 ? 0 : (n / (spikes - 1)) * 2 - 1;
    return {
      x: place * width * 0.27 + (random() - 0.5) * 6,
      lean: place * 0.62 + side + (random() - 0.5) * 0.18,
      long: height * (0.86 - Math.abs(place) * 0.46) * (0.82 + random() * 0.25),
      wide: 5.4 + random() * 3 - Math.abs(place) * 1.6,
      late: Math.abs(place) * 0.1 + random() * 0.05,
      front: random(),
    };
  }).sort((a, b) => a.front - b.front);
  const pieces = Array.from({ length: 26 }, () => ({
    x: (random() - 0.5) * width * 0.6,
    y: -random() * height * 0.62,
    vx: (random() - 0.5) * 60,
    vy: -random() * 46,
    size: 1.6 + random() * 3.6,
    spin: random() * TAU,
  }));
  return frames(count, (t) => {
    const painter = new Painter(width, height, width / 2, height - 8);
    const broken = smooth(0.66, 0.7, t);
    if (!broken) {
      for (const { x, lean, long, wide, late } of list) {
        const grown = smooth(late, late + 0.2, t + 0.09);
        if (grown <= 0) continue;
        const over = 1 + 0.12 * Math.sin(clamp((t - late) / 0.4) * Math.PI);
        const at = (u, v) => {
          const [px, py] = turn(lean)(u, -v);
          return [x + px, py + 2];
        };
        const l = long * grown * over;
        const w = wide * (0.5 + 0.5 * grown);
        const facet = (points, light) =>
          painter.shape(points, ice, { bevel: 1.5, light: () => light, shadow: light > 0 });
        facet([at(-w, 0), at(-w * 0.9, l * 0.68), at(0, l), at(0, 0)], 0.2);
        facet([at(0, 0), at(0, l), at(w * 0.95, l * 0.6), at(w, 0)], -0.24);
        facet(
          [
            at(-w * 0.34, 0),
            at(-w * 0.3, l * 0.72),
            at(0, l),
            at(w * 0.3, l * 0.66),
            at(w * 0.34, 0),
          ],
          0.03,
        );
        painter.line(
          [at(-w * 0.34, l * 0.1), at(-w * 0.3, l * 0.7), at(0, l * 0.97)],
          [ELEMENTS.frost[6]],
        );
      }
      return painter.outline(0.7);
    }
    const s = (t - 0.66) / 0.34;
    for (const { x, y, vx, vy, size, spin } of pieces) {
      const left = size * (1 - s * 0.75);
      if (left < 0.7) continue;
      const center = [x + vx * s, Math.min(-1, y + vy * s + 74 * s * s)];
      const at = turn(spin + s * 5);
      const corner = (u, v) => at(u, v).map((n, k) => n + center[k]);
      painter.shape(
        [corner(-left, 0), corner(0, -left * 1.8), corner(left, 0), corner(0, left * 1.4)],
        ice,
        { bevel: 1, light: () => 0.25 },
      );
    }
    return painter.picture;
  });
};

/** A star that falls to the lower right, with its tail of fire. Origin: the star. */
export const fallingStar = (element, { size = 190, count = 6, radius = 21, room = 12 } = {}) =>
  cycle(count, (_, i) => {
    const energy = new Energy(size, size, size - radius - room, size - radius - room);
    const back = turn(-Math.PI / 4); // u runs along the way of the fall
    energy.add((x, y) => {
      const [u, v] = back(x, y);
      const along = -u / (size * 1.12);
      const far = Math.hypot(x, y);
      const tongue = clouds(u * 0.045 + i * 1.1, v * 0.085, i * 0.8);
      let value = 0;
      if (along > -0.02 && along < 1) {
        const wide = radius * 1.45 * (1 - along) ** 0.8 * (0.62 + tongue * 0.95);
        value = clamp(1.25 - Math.abs(v) / wide) * (1 - along) ** 0.85 * (0.4 + 1.35 * tongue);
      }
      if (far < radius) {
        // Dark plates of stone with fire in the cracks
        const [sx, sy] = [x / radius, y / radius];
        const crack = Math.abs(clouds(sx * 2.4 + 4 + i * 0.12, sy * 2.4 + 9, 2) - 0.5) * 2;
        const rim = smooth(0.45, 1, (sx + sy) * 0.72 + 0.35);
        return clamp(1.1 - crack * 4.2) * 1.35 + 0.2 + rim * 1.15;
      }
      const bow =
        Math.exp(-(far - radius) / 6) * lerp(0.3, 1.3, smooth(-radius * 1.3, radius * 0.6, u));
      return value + bow;
    });
    return energy.toPicture(element);
  });

/** A bird of light that flies to the right. pitch: 0 = level, 0.9 = diving. Origin: its body. */
export const falcon = (
  element,
  { width = 200, height = 220, count = 8, pitch = 0, dive = false } = {},
) =>
  cycle(count, (t, i) => {
    const energy = new Energy(width, height, width * 0.52, height * 0.56);
    const at = (() => {
      const rotate = turn(pitch);
      return (u, v) => rotate(u, v);
    })();
    const beat = dive ? -0.95 : Math.sin(t * TAU);
    const feather = (root, angle, long, wide, power) => {
      const tip = [root[0] + Math.cos(angle) * long, root[1] + Math.sin(angle) * long];
      const middle = [
        (root[0] + tip[0]) / 2 + Math.sin(angle) * long * 0.07,
        (root[1] + tip[1]) / 2 - Math.cos(angle) * long * 0.07,
      ];
      energy.line([at(...root), at(...middle), at(...tip)], wide, {
        glow: 2.6,
        power,
        taper: true,
      });
    };
    const wing = (root, spread, size, power) => {
      // The arm goes up and back, then the long feathers open like a fan
      const lift = -1.25 * spread;
      const elbow = [root[0] - 9 * size, root[1] + Math.sin(lift) * 24 * size - 3];
      const hand = [
        elbow[0] + (dive ? -30 : 6) * size,
        elbow[1] + Math.sin(lift * 1.05) * 24 * size,
      ];
      for (let n = 0; n < 13; n++) {
        const q = n / 12;
        const base =
          q < 0.45
            ? [lerp(root[0], elbow[0], q / 0.45), lerp(root[1], elbow[1], q / 0.45)]
            : [
                lerp(elbow[0], hand[0], (q - 0.45) / 0.55),
                lerp(elbow[1], hand[1], (q - 0.45) / 0.55),
              ];
        const back = Math.PI - 0.35 * spread;
        const out = Math.PI * 0.5 + (spread > 0 ? Math.PI * 1.12 : -0.12);
        const angle = dive
          ? Math.PI + 0.06 * (n - 6) * 0.4
          : lerp(back + (spread > 0 ? 0.5 : -0.55), out, q ** 1.6);
        feather(base, angle, (28 + 44 * q) * size, 2.9 - q * 0.5, power * (0.62 + 0.4 * q));
      }
      energy.line([at(...root), at(...elbow), at(...hand)], 2.5, { glow: 3, power: power * 1.15 });
    };
    wing([5, -4], beat * 0.9 + 0.05, 0.92, 0.72);
    for (let n = 0; n < 5; n++) feather([-20, 1], Math.PI + (n - 2) * 0.17, 34, 2.4, 0.85);
    energy.add((x, y) => {
      const [u, v] = turn(-pitch)(x, y);
      const body = 1.4 - Math.hypot(u / 26, (v - u * 0.05) / 8.4) * 1.15;
      const head = 1.5 - Math.hypot((u - 27) / 9, (v + 4) / 7.4) * 1.15;
      return clamp(Math.max(body, head), 0, 1.25) * (0.7 + 0.4 * noise(u * 0.4, v * 0.6, i));
    });
    energy.line([at(33, -5.5), at(37.5, -4), at(38.5, -0.6)], 1.9, { glow: 1.6, power: 1.5 });
    wing([2, -1], beat, 1.12, 1);
    // The eye is a dark spot in the light
    const [ex, ey] = at(29, -6);
    energy.shape((value, x, y) => (Math.hypot(x - ex, y - ey) < 1.5 ? 0.1 : value));
    return energy.toPicture(element);
  });

/** A lotus as tall as a house that opens. Origin: the ground. */
export const lotus = (element, { width = 270, height = 150, count = 13 } = {}) =>
  frames(count, (t) => {
    const open = smooth(0, 0.5, t);
    const gone = smooth(0.74, 1, t);
    const energy = new Energy(width, height, width / 2, height - 14);
    const petals = [];
    // Three circles of petals, the outer ones lie lower and open further
    for (const [ring, number, long, wide, low] of [
      [0, 5, 98, 19, 0],
      [1, 6, 106, 20, 0.2],
      [2, 5, 100, 21, 0.44],
    ]) {
      for (let n = 0; n < number; n++) {
        const place = (n / (number - 1)) * 2 - 1;
        const spread = lerp(0.2, 0.62 + ring * 0.3, open);
        petals.push({
          angle: place * spread * (1 + low * 0.7),
          long: long * lerp(0.5, 1, open) * (1 - Math.abs(place) * low * 0.32),
          wide: wide * lerp(0.55, 1, open) * (1 - Math.abs(place) * 0.2),
          layer: ring * 10 - Math.abs(place) * 5,
          ring,
        });
      }
    }
    petals.sort((a, b) => a.layer - b.layer);
    for (const { angle, long, wide, ring } of petals) {
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      energy.shape((value, x, y) => {
        const up = (x * sin - y * cos) / long;
        const side = (x * cos + y * sin) / wide;
        if (up < 0 || up > 1) return value;
        const half = Math.sin(Math.PI * up ** 0.72) ** 0.85 * (1 - up * 0.12);
        const far = Math.abs(side) / Math.max(0.02, half);
        if (far > 1) return value;
        const edge = smooth(0.74, 1, far) * 0.8;
        const vein = Math.max(0, Math.cos(side * 9 + Math.sign(side) * up * 2)) ** 6 * 0.2;
        const tip = smooth(0.55, 1, up) * 0.5;
        const petal = 0.2 + 0.1 * ring + edge + vein + tip + (1 - up) ** 3 * 0.5;
        return Math.max(petal * (1 - 0.18 * far), value * 0.32);
      });
    }
    // Light rises from the heart of the flower
    energy.add((x, y) => {
      const heart = clamp(1.2 - Math.hypot(x / 34, (y + 12) / 26)) * 1.1 * open;
      const rays =
        Math.max(0, Math.cos(Math.atan2(x, -y - 4) * 11)) ** 7 *
        clamp(1 - Math.hypot(x, y) / 140) *
        0.42 *
        open;
      return y < 6 ? heart + rays : 0;
    });
    if (gone > 0) {
      energy.shape((value, x, y) => {
        const dust = clouds(x * 0.11, y * 0.11 + t * 3, 4);
        return value * clamp((dust - gone * 0.95 + 0.2) * 4) * (1 - gone * 0.5);
      });
    }
    return energy.toPicture(element);
  });

/** An arrow of light. angle in degrees, 0 = to the right, 90 = down. Origin: the tip is in front. */
export const arrow = (element, angle, { long = 46, count = 3 } = {}) => {
  const rotate = turn((angle * Math.PI) / 180);
  const size = long + 26;
  return cycle(count, (_, i) => {
    const energy = new Energy(size, size);
    const at = (u, v) => rotate(u, v);
    const h = long / 2;
    energy.line([at(h - 4, 0), at(-h * 0.4, 0), at(-h, 0)], 1.3, {
      glow: 3,
      power: 1.05,
      taper: true,
    });
    for (const side of [-1, 1]) {
      energy.line([at(h + 3, 0), at(h - 6, side * 4.6)], 1.2, { glow: 1.6, power: 1.3 });
      energy.line([at(-h + 9, 0), at(-h + 2, side * 3.6)], 1, { glow: 1.4, power: 0.8 });
    }
    const random = seeded(i * 7 + 2);
    for (let n = 0; n < 3; n++) {
      const v = (random() - 0.5) * 10;
      const u = -h * random();
      energy.line([at(u, v), at(u - 9, v)], 0.6, { glow: 1.2, power: 0.6 });
    }
    return energy.toPicture(element);
  });
};

/** A flat ring in the air, under someone who jumps again. */
export const airRing = (element, { width = 64, height = 26, count = 6 } = {}) =>
  frames(count, (t) => {
    const reach = lerp(9, width / 2 - 5, 1 - (1 - t) ** 2);
    return new Energy(width, height)
      .add((x, y) => {
        const far = Math.hypot(x, y * 2.9);
        const wing = 0.6 + 0.4 * noise(Math.atan2(y, x) * 2.6 + 9, t * 5, 1);
        return (
          Math.exp(-(((far - reach) / lerp(3.6, 2, t)) ** 2)) * 1.6 * (1 - t) ** 0.8 * wing +
          clamp(1 - far / 15) * (1 - t * 3) * 1.4
        );
      })
      .toPicture(element);
  });

/** Very small lights, one for each element. Numbers are colours of the element, "." is empty. */
const MOTES = {
  spark: [
    '..4..|..6..|46664|..6..|..4..',
    '.....|..5..|.565.|..5..|.....',
    '.....|.....|..4..|.....|.....',
    '.....|.....|..3..|.....|.....',
  ],
  zig: [
    '...6.|..65.|.665.|..56.|..5..',
    '....5|...6.|.565.|..5..|.4...',
    '.....|..5..|.45..|..4..|.....',
    '.....|.....|..4..|.....|.....',
  ],
  ember: [
    '.54..|5665.|4664.|.44..|.....',
    '.....|.55..|.564.|..3..|.....',
    '.....|.....|..54.|..3..|.....',
    '.....|.....|..3..|.....|.....',
  ],
  flake: [
    '5.4.5|.565.|46664|.565.|5.4.5',
    '..5..|.4.4.|5.6.5|.4.4.|..5..',
    '.....|.4.4.|..5..|.4.4.|.....',
    '.....|.....|..4..|.....|.....',
  ],
  gem: [
    '..5..|.564.|56643|.443.|..3..',
    '..5..|..64.|.5643|..43.|..3..',
    '.....|..5..|.564.|..3..|.....',
    '.....|.....|..4..|.....|.....',
  ],
  petal: [
    '.445.|45554|3454.|.33..|.....',
    '..45.|.4554|.3454|..33.|.....',
    '...4.|..45.|.354.|.34..|.....',
    '.....|.44..|3543.|.33..|.....',
    '.....|.....|34443|.33..|.....',
  ],
  leaf: [
    '....5|..454|.4543|3443.|3....',
    '.....|.4445|34543|.333.|.....',
    '3....|3443.|.4543|..454|....5',
    '..3..|.343.|.454.|.343.|..4..',
  ],
};

export function motes(element, kind) {
  const ramp = ELEMENTS[element];
  return MOTES[kind].map((text) => {
    const rows = text.split('|');
    const picture = new Picture(5, 5);
    rows.forEach((row, y) =>
      [...row].forEach((char, x) => char !== '.' && picture.set(x, y, ramp[Number(char)])),
    );
    return picture;
  });
}

/** Cracks full of light in the ground. Origin: the middle. */
export const cracks = (element, { width = 210, height = 40, count = 8, seed = 5 } = {}) =>
  frames(count, (t) => {
    const random = seeded(seed);
    const energy = new Energy(width, height, width / 2, height * 0.42);
    const reach = smooth(0, 0.2, t + 0.08);
    const power = 1.25 * (1 - smooth(0.3, 1, t)) + 0.05;
    for (let n = 0; n < 11; n++) {
      const angle = (n / 11) * TAU + random() * 0.4;
      const long = (0.5 + random() * 0.5) * reach * width * 0.46;
      const end = [Math.cos(angle) * long, Math.sin(angle) * long * 0.17];
      energy.line(jagged([0, 0], end, 0.3, random, 4), 1.3 * (1 - t * 0.5), {
        glow: 2,
        power,
        taper: true,
      });
    }
    energy.add((x, y) => clamp(1 - Math.hypot(x / 34, y / 7)) * power);
    return energy.toPicture(element);
  });
