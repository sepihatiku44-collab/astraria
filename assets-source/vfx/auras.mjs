// Light that stays around someone. Every animation is a loop. "back" is drawn behind the figure and
// "front" before it, so what circles really goes around. Origin of these two: the feet.
import { clamp, Energy, smooth } from '../render/energy.mjs';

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

/** A ring of signs on the ground: two lines, and a star with eight points that turns. */
export const wards = (element, { radius = 38, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 16, Math.round((radius * 2 + 16) * SQUASH)];
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const far = Math.hypot(x, y / SQUASH);
      const angle = wrap(Math.atan2(y / SQUASH, x) + (t * TAU) / 8);
      const line = (r, w) => clamp(1.3 - Math.abs(far - r) / w);
      const dash = Math.abs(((angle * 8) / TAU) % 1) < 0.7 ? 1 : 0.15;
      return (
        line(radius, 1.4) * dash +
        line(radius * 0.5, 0.8) * 0.6 +
        (far < radius ? 0.16 * (1 - far / radius) : 0)
      );
    });
    const point = (n) => {
      const angle = ((n + t) / 8) * TAU;
      return [Math.cos(angle) * radius * 0.94, Math.sin(angle) * radius * 0.94 * SQUASH];
    };
    for (let n = 0; n < 8; n++) {
      energy.line([point(n), point(n + 3)], 0.7, { glow: 1.6, power: 0.75 });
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
