// Light that stays around someone. Every animation is a loop. "back" is drawn behind the figure and
// "front" before it, so what circles really goes around. Origin of these two: the feet.
import { clamp, Energy, noise, smooth } from '../render/energy.mjs';

const TAU = Math.PI * 2;
const SQUASH = 0.74;
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count));
const [WIDTH, HEIGHT, FEET] = [84, 96, 78];
const wrap = (angle) => ((angle % TAU) + TAU) % TAU;

/** A pool of light around the feet: bright near them, soft at the edge, with moving lines of water. */
export const tide = (element, { radius = 46, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 8, Math.round((radius * 2 + 8) * SQUASH)];
  return cycle(count, (t) =>
    new Energy(width, height)
      .add((x, y) => {
        const v = y / SQUASH;
        const angle = Math.atan2(v, x);
        // Whole numbers of waves, so the loop has no seam
        const edge =
          1 + 0.07 * Math.sin(angle * 5 + t * TAU) + 0.05 * Math.sin(angle * 3 - t * TAU);
        const far = Math.hypot(x, v) / (radius * edge);
        if (far > 1) return 0;
        const soft = 1 - smooth(0.35, 1, far);
        const turn = t * TAU;
        const waves =
          Math.sin(x * 0.21 + 2 * Math.sin(v * 0.13 + turn)) +
          Math.sin(v * 0.25 + 2 * Math.sin(x * 0.11 - turn));
        const line = Math.exp(-((waves / 0.2) ** 2));
        const ripple = Math.exp(-(((far - 0.25 - t * 0.7) / 0.035) ** 2)) * Math.sin(Math.PI * t);
        return soft * (0.5 + 0.55 * line) + ripple * 0.55;
      })
      .toPicture(element, { dither: 1.5, cut: 0.16 }),
  );
};

/** Small tongues of water that stand up around the pool, half of them behind the body. */
export const crown = (element, side, { count = 12, tongues = 14 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (let n = 0; n < tongues; n++) {
      const angle = ((n + 0.5) / tongues) * TAU;
      if (Math.sin(angle) >= 0 !== (side === 'front')) continue;
      const grow = Math.sin(((t + n * 0.382) % 1) * Math.PI);
      const [x, y] = [Math.cos(angle) * 34, Math.sin(angle) * 34 * SQUASH];
      const tall = (side === 'front' ? 9 : 15) * grow;
      if (tall < 2) continue;
      const bend = Math.cos(angle) * 4 * grow;
      energy.line(
        [
          [x, y],
          [x + bend * 0.3, y - tall * 0.5],
          [x + bend, y - tall],
        ],
        1.7,
        { glow: 1.5, power: 0.35 + 0.6 * grow, taper: true },
      );
    }
    return energy.toPicture(element, { dither: 0.6 });
  });

/** [height of the root, angle, length] of the three fins on each side. */
const FINS = [
  [37, 0.86, 48],
  [31, 0.2, 45],
  [25, -0.42, 34],
];
/** Fins of water, like those of a flying fish. They stand out behind the shoulders and beat slowly. */
export const fins = (element, { width = 128, height = 104, feet = 84, count = 12 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(width, height, width / 2, feet);
    const spines = FINS.map(([up, angle, long], n) => {
      const beat = Math.sin(t * TAU - n * 0.8);
      return Array.from({ length: 25 }, (_, i) => {
        const s = i / 24;
        // Bends more and more towards the tip
        const way = angle + beat * 0.1 + (n === 2 ? -0.5 : 0.55) * s * s + beat * 0.16 * s;
        return {
          s,
          at: [8 + Math.cos(way) * long * s, -up - Math.sin(way) * long * s],
          half: 5.6 * Math.sin(Math.PI * s ** 0.62) + 0.4,
        };
      });
    });
    energy.add((x, y) => {
      let light = 0;
      spines.forEach((spine, n) => {
        let best = null;
        for (const point of spine) {
          const off = Math.hypot(Math.abs(x) - point.at[0], y - point.at[1]);
          if (!best || off / point.half < best.off) best = { off: off / point.half, ...point };
        }
        if (best.off > 1.1) return;
        const rim = Math.exp(-(((best.off - 0.85) / 0.22) ** 2)) * 0.75;
        // Water runs outwards and breaks into drops near the tip
        const run = 0.5 + 0.5 * Math.sin(best.s * 13 - t * TAU + n * 2 + best.off * 1.5);
        if (best.s > 0.7 && run < (best.s - 0.7) * 1.9) return;
        light = Math.max(
          light,
          (rim + 0.22 + 0.5 * run * (1 - best.off * 0.6)) * (1.15 - best.s * 0.75),
        );
      });
      return light;
    });
    return energy.toPicture(element, { dither: 0.5 });
  });

/** Light that breaks out below the feet: a soft disc with rays that flicker and slowly turn. */
export const sunburst = (element, { radius = 48, count = 12, points = 20 } = {}) => {
  const [width, height] = [radius * 2 + 8, Math.round((radius * 2 + 8) * SQUASH)];
  return cycle(count, (t) =>
    new Energy(width, height)
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v) / radius;
        if (far > 1) return 0;
        const around = ((Math.atan2(v, x) / TAU + 1) * points + t) % points;
        const n = Math.floor(around);
        const long =
          0.62 + 0.36 * Math.abs(Math.sin(n * 2.4)) * (0.8 + 0.2 * Math.sin(t * TAU + n));
        // Rays get thinner towards their tips
        const wide = 0.5 * (1 - smooth(0.2, long, far));
        const off = Math.abs(around - n - 0.5);
        const ray = off < wide ? 1 - off / (wide + 0.01) : 0;
        const ring = Math.exp(-(((far - 0.44) / 0.03) ** 2)) * 0.5;
        return 1.1 * (1 - smooth(0, 0.5, far)) + ray * 0.95 + ring;
      })
      .toPicture(element, { dither: 1.1, cut: 0.15 }),
  );
};

/** [angle, length, half width] of the feathers of one wing, the lowest first. */
const FEATHERS = [
  [-0.5, 27, 4],
  [-0.14, 35, 4.6],
  [0.2, 42, 5],
  [0.52, 46, 5],
  [0.82, 46, 4.6],
  [1.1, 41, 4],
];
/** Two wings of light with clear feathers. They open and close a little. */
export const wings = (element, { width = 128, height = 104, feet = 84, count = 12 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(width, height, width / 2, feet);
    const beat = Math.sin(t * TAU);
    const feathers = FEATHERS.map(([angle, long, half], n) => ({
      ...{ long, half, n },
      way: angle + beat * (0.05 + n * 0.02),
    }));
    energy.add((sx, y) => {
      const [x, up] = [Math.abs(sx) - 7, -y - 33];
      let light = 0;
      for (const { way, long, half, n } of feathers) {
        // Along and across the feather, which bends up at its end
        const along = x * Math.cos(way) + up * Math.sin(way);
        const s = along / long;
        if (s < 0 || s > 1) continue;
        const across = -x * Math.sin(way) + up * Math.cos(way) - 7 * s * s;
        const wide =
          half *
          (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 0.62 + 0.2))) *
          Math.sqrt(1 - s ** 5);
        const off = Math.abs(across) / wide;
        if (off > 1) continue;
        const rim = Math.exp(-(((off - 0.86) / 0.2) ** 2)) * 0.6;
        const quill = off < 0.14 ? 0.3 : 0;
        const run = 0.12 * Math.sin(s * 9 - t * TAU + n);
        light = Math.max(light, 0.62 + rim + quill + run - s * 0.35);
      }
      return light;
    });
    return energy.toPicture(element, { dither: 0.5 });
  });

/** A wyrm of light that winds up around the body from the feet, and flies around once in every loop. */
export const wyrm = (element, side, { count = 20 } = {}) =>
  cycle(count, (t) => {
    const [width, height, feet] = [116, 116, 92];
    const energy = new Energy(width, height, width / 2, feet);
    const front = side === 'front';
    const placeOf = (s) => {
      const a = t * TAU - s * TAU * 1.25;
      const near = Math.sin(a);
      const wide = 41 - 7 * s;
      // The head is beside the shoulders, the tail near the ground
      const lift = 43 - 40 * s + 3 * Math.sin(s * 15 - t * TAU * 2);
      return { near, at: [Math.cos(a) * wide, near * 12 - lift] };
    };
    const strong = front ? 1 : 0.8;
    const steps = 96;
    const spine = Array.from({ length: steps }, (_, i) => placeOf(i / (steps - 1)));
    const wideOf = (s) => (s < 0.08 ? 2.4 + 26 * s : 4.5 * (1 - s) ** 0.75 + 0.3);
    spine.slice(1).forEach((b, i) => {
      const a = spine[i];
      if (b.near >= 0 !== front) return;
      const s = i / (steps - 1);
      energy.line([a.at, b.at], wideOf(s) * 0.72, {
        ...{ glow: 1.5, power: strong * (0.72 - s * 0.3) },
      });
      // Light runs along the scales, and a short mane lies on the neck
      if (i % 4 === 0) energy.line([a.at, a.at], wideOf(s) * 0.3, { glow: 0.8, power: 0.5 });
      if (i % 4 !== 2 || s > 0.62) return;
      const [dx, dy] = [a.at[0] - b.at[0], a.at[1] - b.at[1]];
      const size = Math.hypot(dx, dy) || 1;
      const fin = 3 + 5 * (1 - s) ** 2;
      const tip = [a.at[0] - (dx / size) * fin, a.at[1] - (dy / size) * fin - fin * 0.8];
      energy.line([a.at, tip], 1.2, { glow: 1, power: strong * 0.7, taper: true });
    });
    const head = spine[0];
    if (head.near >= 0 === front) {
      const behind = spine[3];
      const [dx, dy] = [head.at[0] - behind.at[0], head.at[1] - behind.at[1]];
      const size = Math.hypot(dx, dy) || 1;
      const [ux, uy] = [dx / size, dy / size];
      const from = (f, up) => [head.at[0] + ux * f, head.at[1] + uy * f - up];
      const parts = { glow: 1.2, power: 1.2 * strong };
      energy.line([from(-3, 1), from(2, 1)], 4.4, parts); // skull
      energy.line([from(2, 1.6), from(10, 1)], 2.5, parts); // upper jaw
      energy.line([from(1, -2.4), from(7.5, -5)], 1.5, parts); // lower jaw
      for (const [back, up] of [
        [-11, 11],
        [-13, 5],
        [-9, -4],
      ])
        energy.line([from(-1, 3), from(back, up)], 1.7, { ...parts, taper: true });
      const [ex, ey] = from(3, 3);
      energy.shape((value, x, y) => (Math.hypot(x - ex, y - ey) < 1.3 ? 0.14 : value));
    }
    return energy.toPicture(element, { dither: 0.6 });
  });

/** A sickle moon of light that stands behind the shoulders, with small stars around it. */
export const halo = (element, { width = 128, height = 104, feet = 84, count = 12 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(width, height, width / 2, feet);
    const [cx, cy, radius] = [0, -40 + Math.sin(t * TAU) * 1.2, 40];
    energy.add((x, y) => {
      const far = Math.hypot(x - cx, y - cy);
      const cut = Math.hypot(x - cx, y - cy + 13) - 34;
      const inside = Math.min(radius - far, cut);
      if (inside < -4) return 0;
      if (inside < 0) return 0.34 * (1 + inside / 4);
      const shine = 0.16 * Math.sin((x + y) * 0.13 - t * TAU);
      return 0.56 + Math.exp(-((inside / 1.3) ** 2)) * 0.7 + shine;
    });
    for (let n = 0; n < 7; n++) {
      const a = -Math.PI * (0.06 + (n / 6) * 0.88);
      const [x, y] = [cx + Math.cos(a) * (n % 2 ? 47 : 53), cy + Math.sin(a) * (n % 2 ? 40 : 46)];
      if (y < -feet + 5) continue;
      const size = 1.2 + 2.6 * Math.abs(Math.sin(t * Math.PI + n * 1.1));
      energy.line(
        [
          [x - size, y],
          [x + size, y],
        ],
        0.6,
        { glow: 1, power: 0.9 },
      );
      energy.line(
        [
          [x, y - size],
          [x, y + size],
        ],
        0.6,
        { glow: 1, power: 0.9 },
      );
    }
    return energy.toPicture(element, { dither: 0.6 });
  });

/** Small flames that float around the body and look like candles. */
export const wisps = (element, side, { count = 24, many = 6 } = {}) =>
  cycle(count, (t) => {
    const [width, height, feet] = [116, 104, 84];
    const energy = new Energy(width, height, width / 2, feet);
    for (let n = 0; n < many; n++) {
      const angle = ((n + t) / many) * TAU * 1;
      const near = Math.sin(angle);
      if (near >= 0 !== (side === 'front')) continue;
      // Neighbours take each other's place at the end of the loop, so all have the same height
      const bob = Math.sin(angle * 2) * 7;
      const [cx, cy] = [Math.cos(angle) * 46, near * 17 - 27 + bob];
      const flick = Math.sin(t * TAU * 4 + n) * 1.2;
      energy.add((x, y) => {
        const v = (y - cy) / 8;
        if (v < -1.5 || v > 0.75) return 0;
        const wide = v > 0 ? Math.sqrt(1 - (v / 0.75) ** 2) : (1 + v / 1.5) ** 1.1;
        const off = Math.abs(x - cx - flick * v * v) / (4.2 * wide + 0.3);
        return off < 1.5 ? 1.5 * Math.exp(-off * off * 1.5) * (side === 'front' ? 1 : 0.75) : 0;
      });
    }
    return energy.toPicture(element, { dither: 0.6 });
  });

/** Coloured mist that rises around the body, thick at the feet and around the head. */
export const mist = (element, side, { count = 12, seed = 0 } = {}) =>
  cycle(count, (t) => {
    const [width, height, feet] = [96, 104, 84];
    const energy = new Energy(width, height, width / 2, feet);
    const cloud = (x, y) => {
      // Two clouds that rise and change places, so the loop has no seam
      const one = (part) =>
        noise(x * 0.13 + seed, (y + part * 52) * 0.075, seed + part * 0.5) *
        Math.sin(part * Math.PI);
      return one(t) + one((t + 0.5) % 1);
    };
    energy.add((x, y) => {
      const low = Math.exp(-((x / 27) ** 2) - ((y + 2) / 10) ** 2);
      if (side === 'front') {
        if (y < -16) return 0;
        // Leaves the legs free
        return low * 1.15 * smooth(0.35, 0.8, cloud(x, y)) * smooth(3, 13, Math.abs(x) + y);
      }
      const high = Math.exp(-((x / 27) ** 2) - ((y + 46) / 22) ** 2);
      const rays = 0.72 + 0.28 * Math.sin(Math.atan2(y + 40, x) * 18 + t * TAU);
      const top = Math.exp(-((x / 20) ** 2)) * smooth(-82, -56, y) * smooth(-20, -44, y);
      return (high * 1.05 * rays + low * 0.9) * smooth(0.22, 0.75, cloud(x, y)) * 1.35 + top * 0.24;
    });
    return energy.toPicture(element, { dither: 1.3, cut: 0.14 });
  });

/** Blades of light on the ground that all point outwards from the feet, for a buff of strength. */
export const flare = (element, { radius = 40, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 12, Math.round((radius * 2 + 12) * SQUASH)];
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const far = Math.hypot(x, y / SQUASH) / radius;
      return far < 1 ? 0.75 * (1 - smooth(0, 1, far)) + Math.exp(-(((far - 0.93) / 0.03) ** 2)) : 0;
    });
    for (let n = 0; n < 12; n++) {
      const a = ((n + t) / 12) * TAU;
      const [from, to] = [radius * 0.55, radius * 0.86];
      energy.line(
        [
          [Math.cos(a) * from, Math.sin(a) * from * SQUASH],
          [Math.cos(a) * to, Math.sin(a) * to * SQUASH],
        ],
        1.8,
        { glow: 1.4, power: 0.9, taper: true },
      );
    }
    return energy.toPicture(element, { dither: 0.7 });
  });
};

/** A ring of signs on the ground: two lines, and a star that turns. */
export const wards = (element, { radius = 38, count = 12, points = 8, skip = 3 } = {}) => {
  const [width, height] = [radius * 2 + 16, Math.round((radius * 2 + 16) * SQUASH)];
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const far = Math.hypot(x, y / SQUASH);
      const angle = wrap(Math.atan2(y / SQUASH, x) + (t * TAU) / points);
      const line = (r, w) => clamp(1.3 - Math.abs(far - r) / w);
      const dash = Math.abs(((angle * points) / TAU) % 1) < 0.7 ? 1 : 0.15;
      return (
        line(radius, 1.4) * dash +
        line(radius * 0.5, 0.8) * 0.6 +
        (far < radius ? 0.16 * (1 - far / radius) : 0)
      );
    });
    const point = (n) => {
      const angle = ((n + t) / points) * TAU;
      return [Math.cos(angle) * radius * 0.94, Math.sin(angle) * radius * 0.94 * SQUASH];
    };
    for (let n = 0; n < points; n++) {
      energy.line([point(n), point(n + skip)], 0.7, { glow: 1.6, power: 0.75 });
      const [x, y] = point(n);
      energy.line(
        [
          [x - 1, y],
          [x + 1, y],
        ],
        1.5,
        { glow: 1.6 },
      );
    }
    return energy.toPicture(element, { dither: 0.5 });
  });
};

/** Half the width of a shield at a height from -1 (top) to 1 (tip). */
const shieldHalf = (v) => (v < 0 ? 1 : Math.sqrt(Math.max(0, 1 - v ** 1.7)));

/** Three shields of light that circle the body. Seen from the side they are narrow. */
export const plates = (element, side, { count = 12 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (let n = 0; n < 3; n++) {
      const angle = ((n + t) / 3) * TAU;
      const near = Math.sin(angle);
      if (near >= 0 !== (side === 'front')) continue;
      const [cx, cy] = [Math.cos(angle) * 28, -27 + near * 9];
      const wide = 3 + 7 * Math.abs(near);
      const tall = 12;
      const strong = side === 'front' ? 1 : 0.7;
      energy.add((x, y) => {
        const v = (y - cy) / tall;
        if (v < -1.1 || v > 1.1) return 0;
        const u = Math.abs(x - cx) / wide;
        const half = shieldHalf(clamp(v, -1, 1));
        const inside = Math.min((half - u) * wide, (v + 1) * tall, (1 - v) * tall);
        if (inside < -1.5) return 0;
        const edge = Math.exp(-((inside / 1) ** 2)) * 1.1;
        const cross = Math.min(Math.abs(x - cx), Math.abs(y - cy + 3)) < 0.8 ? 0.45 : 0;
        return strong * (edge + (inside > 0 ? 0.2 + cross * smooth(0, 3, inside) : 0));
      });
    }
    return energy.toPicture(element, { dither: 0.5 });
  });
