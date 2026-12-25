// The water of the Wellcaller, and the forest of the Beastfriend.
import { clamp, Energy, lerp, noise, seeded, smooth } from '../render/energy.mjs';
import { material, Painter } from '../render/paint.mjs';
import { sunburst } from './auras.mjs';
import { sweep } from './blades.mjs';
import { aura, bolt, thorns, turned } from './callings.mjs';
import { explosion, impact, pillar } from './effects.mjs';
import { eight, MIDDLE, ring, sigil } from './index.mjs';
import { cracks, falcon } from './things.mjs';

const TAU = Math.PI * 2;
const SQUASH = 0.74;
const [WIDTH, HEIGHT, FEET] = [112, 104, 84];
const AROUND = [0.5, FEET / HEIGHT];
const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const gauss = (v, wide) => Math.exp(-((v / wide) ** 2));

/** Water that is thrown up in a ring, stands for a moment like a crown, and falls. Origin: the ground. */
const splash = (
  element,
  { radius = 40, tall = 46, fingers = 15, count = 11, seed = 3, drops = 20 } = {},
) => {
  const room = 16;
  const width = Math.round(radius * 2.5 + room * 2);
  const [low, high] = [Math.round(radius * SQUASH * 1.25 + room), Math.round(tall * 1.85 + room)];
  const random = seeded(seed * 31 + 7);
  const list = Array.from({ length: fingers }, (_, n) => ({
    a: ((n + random() * 0.5) / fingers) * TAU,
    long: tall * (0.6 + random() * 0.5),
    late: random() * 0.12,
  }));
  const flying = Array.from({ length: drops }, () => ({
    a: random() * TAU,
    out: radius * (0.3 + random() * 0.75),
    up: tall * (2.6 + random() * 2.2),
    size: 0.9 + random() * 1.8,
  }));
  const made = frames(count, (t) => {
    const energy = new Energy(width, low + high, width / 2, high);
    const wide = radius * lerp(0.35, 1.08, 1 - (1 - t) ** 2.4);
    const rise = Math.sin(Math.PI * clamp(t * 1.15 + 0.06)) ** 0.8;
    const thin = 1 - smooth(0.5, 1, t);
    // The foam at its foot
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v);
      if (far > wide + 9) return 0;
      const angle = Math.atan2(v, x);
      const rough =
        (noise(Math.cos(angle) * 5 + 9, Math.sin(angle) * 5 + 9, seed + t * 4) - 0.5) * 8;
      const edge = gauss(far - wide + rough, 3.6) * 1.1;
      const lace = noise(x * 0.16 + 30, v * 0.16 + 30, t * 3 + seed);
      const sheet = far < wide ? (clamp(lace * 1.7 - 0.6) * 0.8 + 0.16) * thin ** 1.5 : 0;
      return (edge * 0.8 + sheet) * (0.2 + 0.8 * thin);
    });
    // A thin wall of water between the fingers: high in the middle of each
    energy.add((x, y) => {
      if (Math.abs(x) > wide) return 0;
      let light = 0;
      for (const side of [-1, 1]) {
        const foot = side * Math.sqrt(1 - (x / wide) ** 2) * wide * SQUASH;
        const up = foot - y;
        const a = Math.atan2(side * Math.sqrt(1 - (x / wide) ** 2), x / wide);
        const top =
          tall * 0.62 * rise * (0.55 + 0.45 * Math.abs(Math.sin(a * fingers * 0.5 + seed)));
        if (up < 0 || up > top) continue;
        const streak = noise(a * 9 + 40, up * 0.05 - t * 3, seed);
        light = Math.max(light, (0.2 + streak * 0.55) * (1 - up / top) ** 0.35);
      }
      return light * thin;
    });
    for (const { a, long, late } of list) {
      const grown = Math.sin(Math.PI * clamp((t - late) * 1.2 + 0.1)) * long;
      if (grown < 3) continue;
      const foot = [Math.cos(a) * wide, Math.sin(a) * wide * SQUASH];
      const lean = 1 + 0.22 * (grown / tall) + t * 0.12;
      const tip = [foot[0] * lean, foot[1] - grown];
      const middle = [foot[0] * (1 + (lean - 1) * 0.4), foot[1] - grown * 0.55];
      energy.line([tip, middle, foot], 1.9 * (0.3 + thin * 0.7), {
        glow: 1,
        power: 0.6,
        taper: true,
      });
      energy.add(
        (x, y) => clamp(1.7 - Math.hypot(x - tip[0], y - tip[1]) / 2.3) * (0.4 + thin * 0.7),
      );
    }
    for (const { a, out, up, size } of flying) {
      const y = -up * t + tall * 5.4 * t * t;
      if (y > 4) continue;
      const far = out * (0.5 + t * 0.9);
      const [cx, cy] = [Math.cos(a) * far, Math.sin(a) * far * SQUASH + y];
      energy.add((x, py) => clamp(1.8 - Math.hypot(x - cx, (py - cy) * 0.8) / size));
    }
    return energy.toPicture(element, { dither: 0.5 });
  });
  return { frames: made, pivot: [0.5, high / (low + high)] };
};
const crown = (rate, ...at) => {
  const { frames: made, pivot } = splash(...at);
  return [made, rate, pivot];
};

/** A column of water that shoots up out of the ground, opens at the top and falls. Origin: the ground. */
const geyser = (element, { width = 104, height = 176, count = 12, seed = 5 } = {}) =>
  frames(count, (t, i) => {
    const energy = new Energy(width, height, width / 2, height - 20);
    const top = (height - 46) * Math.sin(Math.PI * clamp(0.14 + t * 0.86)) ** 0.7;
    const thin = 1 - smooth(0.6, 1, t);
    energy.add((x, y) => {
      const up = -y;
      if (up < -7 * Math.sqrt(Math.max(0, 1 - (x / 19) ** 2)) || up > top + 14) return 0;
      const share = clamp(up / Math.max(1, top));
      const sway = Math.sin(up * 0.05 - t * 9) * 2;
      const half = (8.5 + 9 * (1 - share) ** 5 + 5 * share ** 3) * (0.35 + 0.65 * thin);
      const rough = (noise(x * 0.12 + 20, up * 0.08 - t * 9, seed) - 0.5) * 5;
      const side = Math.abs(x - sway + rough) / half;
      if (side > 1.25 || up > top - 9 * side ** 2) return 0;
      const streak = noise(x * 0.4 + 30, up * 0.035 - t * 11, seed + 2);
      return (
        (0.18 + gauss(side - 0.86, 0.16) * 0.75 + streak ** 1.6 * 1.5 * (1 - side * 0.6)) *
        (0.4 + 0.6 * thin)
      );
    });
    // The water that falls down on both sides
    const random = seeded(seed * 17);
    for (let n = 0; n < 9; n++) {
      const side = n % 2 ? 1 : -1;
      const out = 14 + random() * 26;
      const late = random() * 0.25;
      const fall = clamp((t - late) * 1.7);
      const at = (s) => [
        side * out * s ** 0.8,
        -top + Math.sin(s * Math.PI * 0.5) * -9 + s * s * (30 + random() * 2) * fall * 1.7,
      ];
      if (fall <= 0) continue;
      energy.line([at(0.05), at(0.45), at(0.8), at(1)].reverse(), 2.1 * thin + 0.3, {
        glow: 1.2,
        power: 0.9 * thin + 0.1,
        taper: true,
      });
    }
    // Foam at the foot
    energy.add((x, y) => {
      const far = Math.hypot(x / (20 + t * 16), y / (8 + t * 4));
      const lump = noise(x * 0.16 + 9, y * 0.2 + i, seed);
      return far > 1 ? 0 : clamp(lump * 1.9 - far * 0.6) * thin;
    });
    return energy.toPicture(element, { dither: 0.5 });
  });

/** A round well full of light, with the moon in it. Rings run over the water. Origin: the middle. */
const moonwell = (element, { radius = 78, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 18, Math.round((radius * 2 + 18) * SQUASH)];
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v) / radius;
      if (far > 1.08) return 0;
      const around = Math.atan2(v, x) / TAU;
      // A rim of stones, each with its own light
      const stone = Math.abs(((((around * 18) % 1) + 1) % 1) - 0.5) * 2;
      const rim = far > 0.88 ? gauss(far - 0.97, 0.06) * (stone < 0.86 ? 1 : 0.2) * 0.8 : 0;
      if (far > 0.93) return rim;
      let light = 0.26 + 0.1 * noise(x * 0.07 + 20, v * 0.1 + 20, 3);
      for (let n = 0; n < 3; n++) {
        const run = (t + n / 3) % 1;
        light += gauss(far - 0.4 - run * 0.52, 0.024) * Math.sin(run * Math.PI) * 0.9;
      }
      // The moon trembles a little
      const wave = Math.sin(v * 0.34 + t * TAU) * 2.2;
      const moon = Math.hypot(x + wave, v + 2) - 25;
      const bite = Math.hypot(x + wave - 11, v - 3) - 20;
      if (moon < 1.5 && bite > -1.5) light += 1.15 * clamp(0.5 - moon / 3) * clamp(0.5 + bite / 3);
      const spark = noise(x * 0.32 + 60, v * 0.32 + 60, 9);
      light += spark > 0.8 ? 0.5 * Math.sin((t + spark * 7) * TAU) ** 2 : 0;
      return Math.max(rim, light);
    });
    return energy.toPicture(element, { dither: 0.8 });
  });
};

const shell = material('3c2014 6c3c1c a8682c d89c48 f8cc80 fff0c0', { shine: 0.5, ambient: 0.36 });
const hat = material('2c1a14 50301c 7c5028 a87c40 d4b070', { ambient: 0.34 });
/** An acorn that turns over while it flies. Origin: its middle. */
const acorn = (count = 8) =>
  cycle(count, (t) => {
    const painter = new Painter(26, 26, 13, 13);
    const a = t * TAU;
    const at = (far, side = 0) => [
      Math.cos(a) * far - Math.sin(a) * side,
      Math.sin(a) * far + Math.cos(a) * side,
    ];
    const lean = (a * 180) / Math.PI;
    painter.limb(at(4), at(6.6), 2.4, 0.5, shell);
    painter.oval(at(1.4), 5, 4.2, lean, shell);
    painter.oval(at(-3), 2.8, 5, lean, hat, {
      light: (u, v) => 0.2 * Math.sin(u * 9) * Math.cos(v * 9),
    });
    painter.limb(at(-5), at(-7.4, 1), 0.9, 0.7, hat);
    return painter.outline(0.4);
  });

const spines = material('241820 483038 74503c a88058 dcb888 fff0d0', { ambient: 0.3 });
const belly = material('7c4c3c b88464 e8bc90 fff0d4', { ambient: 0.5 });
const nose = material('181018 3c2c38 8c7c90', { ambient: 0.4 });
/** A hedgehog that has rolled itself up. Origin: its middle. */
const hedgehog = (count = 8) =>
  cycle(count, (t) => {
    const painter = new Painter(48, 48, 24, 24);
    const a = t * TAU;
    const at = (turn, far) => [Math.cos(a + turn) * far, Math.sin(a + turn) * far];
    for (const [many, long, off] of [
      [17, 18.5, 0],
      [15, 15.4, 0.2],
    ])
      for (let n = 0; n < many; n++) {
        const turn = (n / many) * TAU + off;
        painter.strand([at(turn, 8), at(turn + 0.16, long)], [3.4, 0.4], spines);
      }
    painter.oval([0, 0], 11.6, 11.6, 0, spines, {
      light: (u, v) => 0.22 * Math.sin(Math.atan2(v, u) * 11 - a * 11) * Math.hypot(u, v),
    });
    // The face looks out between the feet
    painter.oval(at(0, 7.4), 7.6, 7, 0, belly);
    painter.oval(at(0, 14), 2.3, 2.3, 0, nose);
    for (const turn of [-0.42, 0.42])
      painter.oval(at(turn, 8.8), 1.6, 1.6, 0, nose, { shadow: false });
    for (const turn of [0.95, -0.95]) painter.oval(at(turn, 9.4), 2.4, 2, 0, belly);
    return painter.outline(0.4);
  });

/** The mark of a paw on the ground. Origin: the middle. */
const paw = (element, { size = 74, count = 9 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(size, Math.round(size * 0.86));
    const come = lerp(1.18, 0.96, smooth(0, 0.3, t)) * (size / 74);
    const light = smooth(0, 0.16, t + 0.08) * (1 - smooth(0.55, 1, t));
    const pads = [
      [0, 9, 14.5, 11.5],
      [-19, -4, 6.4, 8],
      [-7.4, -15, 6.4, 8.4],
      [7.4, -15, 6.4, 8.4],
      [19, -4, 6.4, 8],
    ];
    energy.add((x, y) => {
      let best = 9;
      for (const [px, py, rx, ry] of pads)
        best = Math.min(best, Math.hypot((x / come - px) / rx, (y / come / 0.84 - py) / ry));
      if (best > 1.9) return 0;
      const inside = best < 1 ? 0.42 + 0.3 * (1 - best) : 0;
      return (
        (inside +
          gauss(best - 1, 0.13) * 1.2 +
          0.25 * Math.exp(-(best - 1) * 5) * (best > 1 ? 1 : 0)) *
        light
      );
    });
    return energy.toPicture(element, { dither: 0.5 });
  });

/** Teeth of light close around something. Origin: the middle. */
const bite = (element, { size = 92, count = 7 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(size, size);
    const shut = smooth(0, 0.34, t);
    const gone = smooth(0.45, 1, t);
    for (const side of [-1, 1]) {
      const open = side * lerp(30, 5, shut);
      const at = (n) => {
        const x = lerp(-0.4, 0.4, n / 6) * size * 0.86;
        return [x, open + side * 14 * (1 - (x / (size * 0.42)) ** 2)];
      };
      for (let n = 0; n <= 6; n++) {
        const [x, y] = at(n);
        const long = (n === 1 || n === 5 ? 21 : 12) * (1 - gone * 0.6);
        energy.line(
          [
            [x, y - side * long],
            [x, y - side * long * 0.4],
            [x, y],
          ],
          4.2 * (1 - gone * 0.7),
          {
            ...{ glow: 1.4, power: 1.15 * (1 - gone * 0.7), taper: true },
          },
        );
      }
      const gum = Array.from({ length: 7 }, (_, n) => at(n));
      energy.line(gum, 1.8, { glow: 2.4, power: 0.8 * (1 - gone) });
    }
    if (t > 0.2)
      energy.add((x, y) => clamp(1 - Math.hypot(x, y * 2.4) / (size * 0.4)) * (1 - gone) * 1.1);
    return energy.toPicture(element, { dither: 0.3 });
  });

/** Four claws that tear at the same time: four thin sickles side by side. */
const claws = (element, angle, { size = 176, count = 6 } = {}) => {
  const way = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(way), Math.sin(way)];
  return frames(count, (t) => {
    const energy = new Energy(size, size);
    const head = lerp(-0.4, 1.25, smooth(0, 0.42, t + 0.1));
    const tail = lerp(-1.2, 1.25, smooth(0.25, 1, t));
    energy.add((px, py) => {
      const y0 = py / 0.82;
      const [u, v] = [px * cos + y0 * sin, y0 * cos - px * sin];
      const far = Math.hypot(u, v);
      const turn = Math.atan2(v, u);
      if (turn < tail || turn > head) return 0;
      const along = (turn - tail) / Math.max(0.1, head - tail);
      let light = 0;
      for (let n = 0; n < 4; n++) {
        const r = size * (0.45 - n * 0.076) + Math.sin(turn * 2 + n) * 1.5;
        const thick = 8.4 * Math.sin(Math.PI * clamp(along * 0.9 + 0.06)) ** 0.7 * (1 - t * 0.45);
        const off = (r - far) / Math.max(0.4, thick);
        if (off > -0.5 && off < 1)
          light = Math.max(light, (off < 0.35 ? 1.5 : 0.75 * (1 - off)) * (0.5 + along * 0.7));
      }
      return light;
    });
    return energy.toPicture(element, { dither: 0.3 });
  });
};

const hexEdge = (x, y) => {
  // How far from the edge of the six-sided cell that this place is in
  const [w, h] = [Math.sqrt(3), 3];
  const cell = (dx, dy) => {
    const u = ((((x + dx) % w) + w) % w) - w / 2;
    const v = ((((y + dy) % h) + h) % h) - h / 2;
    return [u, v];
  };
  const [a, b] = [cell(0, 0), cell(w / 2, h / 2)];
  const [u, v] = Math.hypot(...a) < Math.hypot(...b) ? a : b;
  const [p, q] = [Math.abs(u), Math.abs(v)];
  return w / 2 - Math.max(p, p * 0.5 + q * (w / 2));
};
/** Honeycomb that grows over the ground and melts. Origin: the middle. */
const honeycomb = (element, { radius = 88, count = 12, cell = 12, still = false } = {}) => {
  const [width, height] = [radius * 2 + 10, Math.round((radius * 2 + 10) * SQUASH)];
  return (still ? cycle : frames)(count, (t) => {
    const energy = new Energy(width, height);
    const reach = still ? 1 : 1 - (1 - t) ** 2.6;
    const gone = still ? 0 : smooth(0.5, 1, t);
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v) / radius;
      if (far > reach || far > 1) return 0;
      const edge = hexEdge(x / cell + 50, v / cell + 50);
      const wall = gauss(edge, 0.1) * 1.1;
      const shine =
        0.5 + 0.5 * Math.sin(Math.floor(x / 19) * 2.3 + Math.floor(v / 17) * 4.1 + t * TAU);
      const front = still ? 0 : gauss(far - reach, 0.09) * 1.2;
      const fade = still ? smooth(1, 0.55, far) * smooth(0.1, 0.4, far) : 1;
      return (wall + (edge > 0.2 ? 0.16 + shine * 0.2 : 0) + front) * fade * (1 - gone) ** 0.8;
    });
    return energy.toPicture(element, { dither: 0.7 });
  });
};

/** Bees around somebody, each with a dotted way behind it. side: behind the body, or before it. */
const bees = (element, side, { count = 24, many = 5 } = {}) =>
  cycle(count, (t, i) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    const at = (n, when) => {
      const a = (when + n / many) * TAU;
      return {
        x: Math.cos(a) * (36 + 5 * Math.sin(n * 2)),
        y: -30 + ((n * 17) % 34) - 12 + Math.sin(a) * 12 + Math.sin(a * 3 + n) * 5,
        near: Math.sin(a),
      };
    };
    for (let n = 0; n < many; n++) {
      for (let k = 1; k < 6; k++) {
        const dot = at(n, t - k * 0.022);
        if (dot.near >= 0 !== (side === 'front')) continue;
        energy.add(
          (x, y) => clamp(1.4 - Math.hypot(x - dot.x, y - dot.y) / 1.1) * (0.75 - k * 0.11),
        );
      }
      const bee = at(n, t);
      if (bee.near >= 0 !== (side === 'front')) continue;
      const flap = i % 2 ? 1 : 0.55;
      energy.add((x, y) => {
        const [u, v] = [x - bee.x, y - bee.y];
        const body = Math.hypot(u / 4.6, v / 3.4);
        const wing = Math.min(
          Math.hypot((u - 2) / 2.2, (v + 5) / (3.6 * flap)),
          Math.hypot((u + 2) / 2.2, (v + 5) / (3.6 * flap)),
        );
        if (body < 1) return Math.abs(((u + 20) % 3.4) - 1.7) < 0.75 ? 0.16 : 0.85;
        return wing < 1 ? 1.3 : body < 1.3 ? 0.2 : 0;
      });
    }
    return energy.toPicture(element, { dither: 0.2 });
  });

/** A voice that can be seen: rough rings that run outwards, torn by lines. Origin: the middle. */
const roar = (element, { radius = 134, count = 11 } = {}) => {
  const [width, height] = [radius * 2 + 12, Math.round((radius * 2 + 12) * SQUASH)];
  return frames(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v) / radius;
      if (far > 1.02) return 0;
      const angle = Math.atan2(v, x);
      const tooth = Math.abs((((angle / TAU) * 22 + 22) % 1) - 0.5);
      let light = 0;
      for (let n = 0; n < 4; n++) {
        const run = t * 1.45 - n * 0.16;
        if (run < 0.05 || run > 1) continue;
        light += gauss(far - run - tooth * 0.09, 0.035) * 1.25 * (1 - run * 0.7);
      }
      const line = noise(Math.cos(angle) * 9 + 20, Math.sin(angle) * 9 + 20, 4) ** 3 * 2.4;
      const inside = far < t * 1.45 && far > t * 1.2 - 0.35 ? line * 0.55 : 0;
      return (light + inside) * (1 - smooth(0.6, 1, t) * 0.75);
    });
    return energy.toPicture(element, { dither: 0.6 });
  });
};

export const buildCallerVfx = () => ({
  // Wellcaller
  ...turned('shot-ladle-toss', 14, (a) => bolt('brook', a, { ball: 5.4, tail: 28, seed: 7 })),
  ...turned('shot-dropling-spit', 14, (a) => bolt('brook', a, { ball: 3.8, tail: 14, seed: 3 })),
  'brook-splash': crown(20, 'brook', { radius: 30, tall: 34, fingers: 11, count: 9 }),
  'brook-crown': crown(18, 'brook', {
    radius: 66,
    tall: 58,
    fingers: 19,
    count: 11,
    seed: 6,
    drops: 34,
  }),
  'brook-tide': crown(17, 'brook', {
    radius: 118,
    tall: 86,
    fingers: 27,
    count: 12,
    seed: 9,
    drops: 56,
  }),
  'brook-geyser': [geyser('brook'), 17, [0.5, 156 / 176]],
  'brook-ring': [ring('brook', { width: 230, count: 9 }), 20, MIDDLE],
  'brook-spark': [impact('brook', { size: 76, count: 6, seed: 21, rays: 9 }), 24, MIDDLE],
  'brook-sigil': [sigil('brook', { radius: 52 }), 22, MIDDLE],
  'moonwell-field': [moonwell('brook'), 10, MIDDLE],
  'moonwell-light': [pillar('brook', { width: 60, height: 120, count: 10 }), 16, [0.5, 98 / 120]],
  // Beastfriend
  'shot-acorn-shot': [acorn(), 22, MIDDLE],
  'shot-hedgehog-roll': [hedgehog(), 18, MIDDLE],
  'meadow-ring': [ring('meadow', { width: 230, count: 9 }), 20, MIDDLE],
  'meadow-spark': [impact('meadow', { size: 76, count: 6, seed: 25, rays: 9 }), 24, MIDDLE],
  'meadow-sigil': [sigil('meadow', { radius: 52 }), 22, MIDDLE],
  'meadow-burst': [explosion('meadow', { size: 150, count: 10, seed: 27 }), 22, [0.5, 0.6]],
  'paw-mark': [paw('gold'), 13, MIDDLE],
  'fox-bite': [bite('gold'), 22, MIDDLE],
  ...eight('elder-claws', 22, (a) => claws('fang', a)),
  ...eight('fox-leap', 24, (a) =>
    sweep('gold', a, [70, -70], { radius: 44, thick: 14, size: 100, seed: 12 }),
  ),
  'kite-dive': [
    falcon('fang', { width: 190, height: 206, pitch: 0.9, dive: true }),
    16,
    [0.52, 0.56],
  ],
  'kite-up': [falcon('fang', { width: 140, height: 152 }), 14, [0.52, 0.56]],
  'honey-comb': [honeycomb('gold'), 15, MIDDLE],
  'wild-roar': [roar('meadow'), 17, MIDDLE],
  'wild-vines': [
    thorns(13, { width: 290, height: 204, count: 12, stems: 27, reach: 112, tall: 62 }),
    11,
    [0.5, 0.64],
  ],
  'wild-cracks': [cracks('gold', { width: 210, height: 96, count: 8, seed: 12 }), 8, [0.5, 0.42]],
  ...aura('honey-treat', {
    ground: sunburst('gold', { radius: 46, points: 6 }),
    back: bees('gold', 'back'),
    front: bees('gold', 'front'),
    wide: AROUND,
  }),
});
