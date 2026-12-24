// The effects of the skills. Each function returns the frames of one animation, any element.
import { clamp, clouds, Energy, jagged, lerp, noise, seeded, smooth } from '../render/energy.mjs';

const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const TAU = Math.PI * 2;

/** Lightning from the sky to the ground. The foot of the picture is where it lands. */
export const lightning = (element, seed, { width = 150, height = 250, count = 7 } = {}) =>
  frames(count, (t, i) => {
    const random = seeded(seed * 31 + (i >> 1)); // keeps its way for two frames, then jumps
    const energy = new Energy(width, height, width / 2, height - 16);
    const power = [1, 1.15, 1, 0.8, 0.62, 0.42, 0.26][i] ?? 0.3;
    const start = [(random() - 0.5) * 46, -height + 8];
    const edge = width / 2 - 14;
    const main = jagged(start, [0, 0], 0.44, random, 6).map(([x, y]) => [
      edge * Math.tanh(x / edge),
      y,
    ]);
    if (t < 0.75) energy.line(main, i < 2 ? 3.4 : 2.2, { glow: 6, power });
    else energy.line(main, 0.8, { glow: 3, power });
    for (let n = 0; n < 6; n++) {
      const root = main[Math.floor((0.15 + random() * 0.7) * main.length)];
      const side = random() < 0.5 ? -1 : 1;
      const end = [root[0] + side * (16 + random() * 26), root[1] + 16 + random() * 40];
      energy.line(jagged(root, end, 0.8, random, 4), 1.1, {
        glow: 2.6,
        power: power * 0.85,
        taper: true,
      });
    }
    // Light jumps up where it hits
    const splash = clamp(1.2 - t * 1.3);
    for (let n = 0; n < 9; n++) {
      const angle = -Math.PI * (0.06 + 0.88 * random());
      const long = (10 + random() * 26) * (0.5 + t);
      const tip = [Math.cos(angle) * long * 1.5, Math.sin(angle) * long];
      energy.line(jagged([0, -1], tip, 0.5, random, 2), 1, { glow: 2, power: splash, taper: true });
    }
    energy.add((x, y) => {
      const far = Math.hypot(x / 2.6, y * 1.5) / 14;
      return Math.max(0, 1 - far) * 1.3 * splash;
    });
    return energy.toPicture(element);
  });

/** Small lightning that runs around a body. */
export const crackle = (element, seed, { size = 92, count = 6 } = {}) =>
  cycle(count, (_, i) => {
    const random = seeded(seed * 97 + i);
    const energy = new Energy(size, size);
    for (let n = 0; n < 6; n++) {
      const angle = random() * TAU;
      const next = angle + (random() < 0.5 ? -1 : 1) * (0.7 + random() * 1.1);
      const [r1, r2] = [(0.2 + random() * 0.14) * size, (0.3 + random() * 0.18) * size];
      const a = [Math.cos(angle) * r1 * 0.8, Math.sin(angle) * r1];
      const b = [Math.cos(next) * r2 * 0.8, Math.sin(next) * r2];
      energy.line(jagged(a, b, 0.55, random, 4), 1, { glow: 2.6, power: 0.7 + random() * 0.4 });
    }
    return energy.toPicture(element);
  });

/** A column of light that breaks out of the ground, stands and thins out. Origin: the ground. */
export const pillar = (
  element,
  { width = 170, height = 250, count = 11, bolts = 0, seed = 1 } = {},
) =>
  frames(count, (t, i) => {
    const random = seeded(seed + i * 7);
    const energy = new Energy(width, height, width / 2, height - 22);
    const grow = smooth(0, 0.16, t + 0.05);
    const thin = 1 - smooth(0.45, 1, t);
    const wide = width * 0.29 * grow * (0.12 + 0.88 * thin);
    const power = 1.25 - 0.75 * smooth(0.5, 1, t);
    const top = -height * smooth(0, 0.14, t + 0.06);
    energy.add((x, y) => {
      if (y < top || y > 7) return 0;
      const base = y > -3 ? clamp(1 - Math.hypot(x / (wide * 2.1 + 1), (y + 3) / 9)) ** 0.5 : 1;
      const flare = 1 + 1.1 * Math.exp(y / 17) + 0.22 * (-y / height);
      const edge = (noise(y * 0.06 + t * 16, 3, x > 0 ? 1 : 7) - 0.5) * 0.5;
      const far = Math.abs(x) / (wide * flare + 0.5) + edge;
      const core = clamp(1.5 - far * 1.5);
      const streaks = noise(x * 0.32, y * 0.026 + t * 14, i * 0.2);
      const end = smooth(-height + 24, -height + 90, y); // melts into the sky
      return end * base * power * core ** 1.4 * (0.3 + 1.05 * streaks);
    });
    // The ring of light on the ground
    energy.add((x, y) => {
      const reach = lerp(12, width * 0.48, smooth(0, 0.7, t));
      const far = Math.hypot(x, y * 3.4);
      const ring = Math.exp(-(((far - reach) / 7) ** 2)) * (1.1 - t);
      const pool = Math.max(0, 1 - far / (reach + 1)) * 0.6 * (1 - t);
      return y > -16 ? ring + pool : 0;
    });
    for (let n = 0; n < bolts; n++) {
      if (t > 0.8) break;
      const side = n % 2 ? 1 : -1;
      const x0 = side * wide * (0.4 + random());
      const a = [x0, -height * (0.5 + random() * 0.5)];
      const b = [side * wide * (0.7 + random() * 1.1), -random() * 40];
      energy.line(jagged(a, b, 0.6, random, 5), 1.2, { glow: 3, power: 1.1 - t * 0.7 });
    }
    return energy.toPicture(element);
  });

/** A wave that runs over the ground to both sides. Origin: the middle, on the ground. */
export const shockwave = (element, { width = 300, height = 74, count = 9, seed = 3 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height, width / 2, height - 16);
    const reach = (width / 2 - 12) * (1 - (1 - t) ** 2.2);
    const fade = 1 - smooth(0.45, 1, t);
    energy.add((x, y) => {
      const far = Math.hypot(x, y * 4.2);
      const ring = Math.exp(-(((far - reach) / lerp(5, 10, t)) ** 2));
      const inner = far < reach ? 0.35 * (far / (reach + 1)) ** 3 : 0;
      return y > -reach / 4.2 - 6 ? (ring * 1.15 + inner) * fade : 0;
    });
    // Tongues of energy stand up from the front of the wave
    energy.add((x, y) => {
      if (y > 2) return 0;
      const near = Math.exp(-(((Math.abs(x) - reach) / 15) ** 2));
      const high = near * (46 - 20 * t) * (0.35 + 0.9 * noise(x * 0.16 + seed, t * 6));
      if (high < 2) return 0;
      return clamp(1 + y / high) * near * 1.35 * fade;
    });
    return energy.toPicture(element);
  });

/** Fire that swells, tears open and turns to smoke. */
export const explosion = (element, { size = 220, count = 13, seed = 5, flat = 1 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(size, size, size / 2, size * 0.6);
    const radius = size * 0.42 * (0.25 + 0.75 * (1 - (1 - t) ** 3));
    const heat = 1.5 * (1 - t) ** 0.9 + 0.1;
    energy.add((x, y) => {
      const lift = y + t * 20;
      const far = Math.hypot(x, lift * (lift > 0 ? 1.5 : flat)) / radius;
      if (far > 1.35) return 0;
      const angle = Math.atan2(lift, x);
      const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
      const boil = clouds(x * 0.05 + seed, lift * 0.05 - t * 1.4, t * 2.6 + seed);
      const torn = clouds(cx * 2.4 + 7, cy * 2.4 + far * 1.4 - t * 2, seed);
      const body = clamp((1.12 - far + (torn - 0.5) * 0.9) * 2.2);
      const holes = smooth(0.25, 0.95, t) * 1.25;
      return body * clamp(heat * (0.4 + boil * 1.15) - holes * (1 - boil) * 0.9, 0, 1.4);
    });
    // First a flash, then sparks fly out
    energy.add((x, y) => {
      const angle = Math.atan2(y, x);
      const spikes = 0.62 + 0.38 * Math.cos(angle * 8 + seed) * Math.cos(angle * 3);
      return clamp(1 - Math.hypot(x, y) / (size * 0.42 * spikes)) * 2.4 * clamp(1 - t * 6);
    });
    const random = seeded(seed * 13);
    for (let n = 0; n < 26; n++) {
      const angle = random() * TAU;
      const speed = 0.5 + random() * 0.62;
      const from = size * 0.46 * speed * (1 - (1 - t) ** 2);
      const to = from + 9 * (1 - t);
      const drop = t * t * 26;
      const at = (r) => [Math.cos(angle) * r, Math.sin(angle) * r * 0.9 + drop];
      if (t > 0.04)
        energy.line([at(from), at(to)], 0.9, { glow: 1.5, power: 1.15 * (1 - t) + 0.1 });
    }
    return energy.toPicture(element);
  });

/** Flames that burn on the ground. Origin: the ground. */
export const flames = (element, { width = 84, height = 76, count = 8, seed = 2 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(width, height, width / 2, height - 6);
    const turn = [Math.cos(t * TAU) * 1.1, Math.sin(t * TAU) * 1.1];
    energy.add((x, y) => {
      if (y > 3) return 0;
      const high = -y / (height - 10);
      const side = Math.abs(x) / (width / 2);
      const lick = clouds(x * 0.09 + turn[0] + seed, y * 0.055 + turn[1], seed);
      const waver = noise(x * 0.13 + seed, (t * 8) % 8, 4);
      const body = 1.25 - side ** 2 * 1.25 - high * (1.15 + 0.6 * waver);
      return clamp((body + (lick - 0.5) * 1.5) * 1.05, 0, 1.15) * smooth(3, -5, y);
    });
    return energy.toPicture(element);
  });

/** Energy that streams up around someone who gathers strength. Origin: the feet. */
export const aura = (element, { width = 96, height = 124, count = 8, seed = 9 } = {}) =>
  cycle(count, (t, i) => {
    const energy = new Energy(width, height, width / 2, height - 10);
    energy.add((x, y) => {
      const high = -y / (height - 14);
      if (high < -0.05 || high > 1) return 0;
      const half =
        (width / 2 - 8) *
        (0.62 + 0.42 * Math.sin(Math.min(1, high * 1.5 + 0.12) * Math.PI)) *
        (1 - high * 0.45);
      // The streaks repeat after one round: the noise is read on a circle
      const flow = (high * 2.4 + t) * TAU;
      const streak = noise(x * 0.2 + seed, Math.cos(flow) * 1.6 + 5, Math.sin(flow) * 1.6 + 5);
      const far = Math.abs(x) / half + (streak - 0.5) * 0.55;
      const shell = Math.exp(-(((far - 0.86) / 0.2) ** 2)) * 1.05;
      const inside = far < 0.9 ? 0.26 : 0;
      return (
        (shell + inside) * (1 - high) ** 0.55 * (0.5 + streak * 0.85) * smooth(-0.05, 0.12, high)
      );
    });
    const random = seeded(seed);
    for (let n = 0; n < 12; n++) {
      const x = (random() - 0.5) * (width - 24);
      const at = (random() + i / count) % 1;
      const y = -at * (height - 22);
      energy.line(
        [
          [x, y],
          [x, y - 7],
        ],
        0.8,
        { glow: 1.4, power: 1 - at },
      );
    }
    return energy.toPicture(element);
  });

/**
 * A circle of signs that turns. tilt: 1 = seen from the front, 4 = lying on the ground.
 * points = corners of the star in the middle.
 */
export const circle = (
  element,
  { radius = 80, tilt = 3.6, count = 12, points = 6, seed = 1 } = {},
) => {
  const width = Math.ceil(radius * 2 + 14);
  const height = Math.ceil((radius * 2) / tilt + 14);
  const random = seeded(seed * 5 + 2);
  const signs = Array.from({ length: points * 3 }, () =>
    Array.from({ length: 6 }, () => random() < 0.62),
  );
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    // Turns by one corner in a round, which looks the same as the start
    const turn = (t / points) * TAU;
    const line = tilt > 2 ? 2.3 : 1.4;
    const ring = (far, r, w) => clamp(1.25 - Math.abs(far - r) / w);
    energy.add((x, y) => {
      const v = y * tilt;
      const far = Math.hypot(x, v);
      if (far > radius + 5) return 0;
      const thick = line * (1 + (Math.abs(v) / (far || 1)) * (tilt - 1) * 0.42);
      let value = Math.max(
        ring(far, radius, thick),
        ring(far, radius * 0.8, thick * 0.8),
        ring(far, radius * 0.44, thick * 0.8),
      );
      const angle = Math.atan2(v, x);
      // Signs between the two outer rings
      if (far > radius * 0.83 && far < radius * 0.97) {
        const place = (((angle - turn) / TAU + 2) % 1) * signs.length;
        const sign = signs[Math.floor(place)];
        const column = Math.floor((place % 1) * 4);
        const row = Math.floor(((far - radius * 0.83) / (radius * 0.14)) * 2);
        if (column < 3 && sign[row * 3 + column]) value = Math.max(value, 0.8);
      }
      // Two stars that turn against each other
      for (const [direction, r, power] of [
        [1, 0.8, 0.95],
        [-1, 0.44, 0.8],
      ]) {
        const step = TAU / points;
        for (let k = 0; k < points; k++) {
          const a = k * step + turn * direction;
          const b = a + step * (points > 5 ? 2 : 2);
          const [ax, ay, bx, by] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)].map(
            (n) => n * radius * r,
          );
          const [dx, dy] = [bx - ax, by - ay];
          const s = clamp(((x - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy));
          const off = Math.hypot(x - ax - dx * s, (v - ay - dy * s) / (1 + (tilt - 1) * 0.3));
          value = Math.max(value, clamp(1.15 - off / (line * 0.8)) * power);
        }
      }
      const glow = 0.13 * (1 - far / (radius + 5)) + 0.16 * Math.exp(-Math.abs(far - radius) / 5);
      return value * 0.92 + glow;
    });
    return energy.toPicture(element, { dither: 0.6 });
  });
};

/** The light a blade leaves behind. from, to in degrees, 0 = forward, -90 = up. */
export const slash = (
  element,
  { from, to, radius = 56, thick = 22, squeeze = 0.8, count = 5, size = 150, seed = 4 },
) =>
  frames(count, (t) => {
    const energy = new Energy(size, size);
    const direction = Math.sign(to - from);
    const span = Math.abs(to - from);
    const head = (1 - (1 - clamp(t * 1.5 + 0.42)) ** 2) * span;
    const tail = smooth(0.2, 1.25, t) * span;
    const fade = 1 - smooth(0.45, 1.15, t) * 0.8;
    energy.add((x, y) => {
      const v = y / squeeze;
      const far = Math.hypot(x, v);
      if (far > radius + 4 || far < radius - thick * 1.5) return 0;
      let angle = ((Math.atan2(v, x) * 180) / Math.PI - from) * direction;
      angle = ((angle % 360) + 360) % 360;
      if (angle > head || angle < tail) return 0;
      const along = (angle - tail) / Math.max(1, head - tail);
      const wide = thick * Math.sin(Math.PI * clamp(along * 0.82 + 0.05)) ** 0.7 * (1 - 0.35 * t);
      const depth = (radius - far) / Math.max(0.5, wide);
      if (depth > 1 || depth < -0.12) return 0;
      const streak = noise(far * 0.6 + seed, angle * 0.012 + t, seed);
      const edge = Math.exp(-((depth / 0.2) ** 2)) * 1.5;
      return (
        (edge + (1 - depth) ** 1.1 * (0.12 + 1.15 * streak ** 1.4)) * (0.45 + 0.8 * along) * fade
      );
    });
    return energy.toPicture(element);
  });

/** One long straight cut through the air, thin at both ends. angle in degrees. */
export const cut = (element, angle, { length = 230, thick = 4.4, count = 6 } = {}) => {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const width = Math.ceil(Math.abs(cos) * length + 34);
  const height = Math.ceil(Math.abs(sin) * length + 34);
  return frames(count, (t) => {
    const energy = new Energy(width, height);
    const open = [0.35, 1, 0.9, 0.6, 0.35, 0.18][Math.round(t * (count - 1))] ?? 0.2;
    energy.add((x, y) => {
      const along = (x * cos + y * sin) / (length / 2);
      const side = -x * sin + y * cos;
      if (Math.abs(along) > 1) return 0;
      const wide = thick * open * (1 - along * along) + 0.25;
      return (
        (clamp(1.5 - Math.abs(side) / wide) * 1.2 +
          0.36 * Math.exp(-Math.abs(side) / (wide * 1.8)) * (1 - along ** 2)) *
        (0.45 + 0.6 * open)
      );
    });
    return energy.toPicture(element);
  });
};

/** Energy that shoots forward. Origin: where it starts, at the left. */
export const beam = (element, { length = 330, height = 70, count = 9, seed = 6 } = {}) =>
  frames(count, (t, i) => {
    const energy = new Energy(length + 24, height, 14, height / 2);
    const reach = length * smooth(0, 0.22, t + 0.09);
    const tail = length * smooth(0.5, 1.05, t) * 0.9;
    const wide = height * 0.21 * (1 - smooth(0.35, 1, t) * 0.86);
    energy.add((x, y) => {
      if (x < tail - 6 || x > reach + 10) return 0;
      const nose = clamp((reach + 10 - x) / 34) ** 0.6;
      const root = clamp((x - tail + 8) / 22);
      const swirl = Math.sin(x * 0.075 - t * 26) * wide * 0.3;
      const rough = (noise(x * 0.07 - t * 22, y * 0.12, seed) - 0.5) * wide * 1.5;
      const far = Math.abs(y + swirl * 0.35 + rough * 0.4) / (wide * nose * root + 0.4);
      const streak = noise(x * 0.035 - t * 24, y * 0.4, seed + 3);
      return (
        clamp(1.6 - far * 1.35, 0, 1.2) * (0.35 + 0.95 * streak) +
        0.2 * Math.exp(-far * 0.8) * nose * root
      );
    });
    // Two threads wind around it
    for (const side of [1, -1]) {
      const thread = [];
      for (let x = Math.max(0, tail); x <= reach; x += 6) {
        thread.push([x, Math.sin(x * 0.06 - t * 20 + (side > 0 ? 0 : Math.PI)) * wide * 1.9]);
      }
      if (thread.length > 1) energy.line(thread, 0.9, { glow: 1.8, power: 0.95 * (1 - t * 0.7) });
    }
    if (i < 3) energy.add((x, y) => clamp(1 - Math.hypot(x, y) / 22) * 1.6);
    return energy.toPicture(element);
  });

/** The star of light where something is hit: long spikes, a white heart, splinters that fly off. */
export const impact = (element, { size = 84, count = 6, seed = 8, rays = 9 } = {}) =>
  frames(count, (t, i) => {
    const random = seeded(seed);
    const energy = new Energy(size, size);
    const open = 1 - (1 - t) ** 3;
    const tilt = 0.35 + random() * 0.3;
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    // A star with four points, like light in a lens
    const reach = size * (0.3 + 0.2 * open) * (1 - 0.55 * t);
    energy.add((x, y) => {
      const u = Math.abs(x * cos + y * sin) / reach;
      const v = Math.abs(y * cos - x * sin) / (reach * 0.72);
      return clamp(1.12 - (u ** 0.5 + v ** 0.5)) * 5 * (1 - t) ** 1.2;
    });
    energy.add((x, y) => clamp(1 - Math.hypot(x, y) / (size * 0.2 * (1 - t))) * 1.9 * (1 - t));
    for (let n = 0; n < rays; n++) {
      const angle = (n / rays) * TAU + (random() - 0.5) * 0.9;
      const long = size * (0.24 + random() * 0.24);
      const from = long * smooth(0.05, 1, t) * 0.95;
      const to = long * Math.min(1, 0.3 + open * 0.9);
      const at = (r) => [Math.cos(angle) * r, Math.sin(angle) * r];
      if (i > 0 && to > from) {
        const width = (0.7 + random()) * (1 - t) + 0.3;
        energy.line([at(to), at(from)], width, { glow: 1.6, power: 1.3 - t * 0.7, taper: true });
      }
    }
    return energy.toPicture(element);
  });

/** A ball of energy with a tail, flying to the right. */
export const missile = (element, { width = 54, height = 28, count = 4, seed = 2 } = {}) =>
  cycle(count, (_, i) => {
    const energy = new Energy(width, height, width - height / 2, height / 2);
    energy.add((x, y) => {
      const ball = clamp(1.7 - Math.hypot(x, y) / (height * 0.23));
      const back = -x / (width - height);
      if (back < 0) return ball + 0.25 * Math.exp(-Math.hypot(x, y) / 5);
      const wave = (noise(x * 0.16 + i * 3, y * 0.3, seed) - 0.5) * 7;
      const wide = height * 0.3 * (1 - back) + 0.4;
      return ball + clamp(1.1 - Math.abs(y + wave * back) / wide) * (1 - back) * 0.95;
    });
    return energy.toPicture(element);
  });

/** Soft light. Dark enough to lie over everything. */
export const glow = (element, { size = 200 } = {}) => [
  new Energy(size, size)
    .add((x, y) => 0.52 * clamp(1 - Math.hypot(x, y) / (size / 2)) ** 1.7)
    .toPicture(element, { dither: 1, cut: 0.08 }),
];

/** Rays that turn slowly behind something holy. */
export const rays = (element, { size = 220, count = 10, points = 12 } = {}) =>
  cycle(count, (t) =>
    new Energy(size, size)
      .add((x, y) => {
        const far = Math.hypot(x, y) / (size / 2);
        if (far > 1) return 0;
        const angle = Math.atan2(y, x) + (t * TAU) / points;
        const ray =
          Math.max(0, Math.cos(angle * points)) ** 5 * 0.8 +
          Math.max(0, Math.cos(angle * points * 0.5 + 1)) ** 9 * 0.5;
        return ray * (1 - far) ** 1.1 * 0.85 * smooth(0.04, 0.2, far) + clamp(1 - far * 5);
      })
      .toPicture(element),
  );
