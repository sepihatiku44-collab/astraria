// Things of the story: crates with supplies, the waystone, and potions.
import { material, Painter, rgb } from '../render/paint.mjs';
import { gold, GOLD_LINE, leather, white, wood } from '../heroes/materials.mjs';

const stone = material('1a1c34 30365a 4c5680 7480a4 a4b0c8 d8e0ec', { ambient: 0.26 });
const moss = material('17382c 285c38 458444 74ac50 b0d470', { ambient: 0.3 });
const canvas = material('5c4430 8c6c48 bc9c6c e0c898 f8ecc8', { ambient: 0.34 });
const ribbon = material('5c1f45 8c2c50 b8405c e06874 f8a498');
const RUNE = {
  asleep: ['#39406a', '#4c5680'].map(rgb),
  awake: ['#ffffff', '#b8f8ff', '#58d8f8'].map(rgb),
};
const crystal = (colours) => material(colours, { ambient: 0.5, shine: 0.6 });

/** A wooden crate with a cloth on it. bounce: it hops, so nobody walks past. */
export function crate(bounce) {
  const painter = new Painter(40, 40, 20, 36);
  const y = -Math.round(bounce);
  const board = (top, bottom, light) =>
    painter.shape(
      [
        [-11, y + top],
        [11, y + top],
        [11, y + bottom],
        [-11, y + bottom],
      ],
      wood,
      { bevel: 1.6, light: () => light, folds: (x, v) => Math.sin(v * 2.4) * 0.12 },
    );
  board(-18, -12, 0.06);
  board(-12, -6, 0);
  board(-6, 0, -0.05);
  for (const x of [-9.4, 9.4]) painter.limb([x, y - 17], [x, y - 1], 1.9, 1.9, leather);
  painter.limb([-9, y - 2.4], [9, y - 15.6], 1.5, 1.5, leather);
  painter.shape(
    [
      [-12.5, y - 17],
      [-9, y - 22],
      [-1, y - 24],
      [8, y - 22.6],
      [12.5, y - 17],
      [9, y - 14],
      [4, y - 16],
      [-2, y - 13.4],
      [-8, y - 15.6],
    ],
    canvas,
    { bevel: 4, folds: (x) => Math.sin(x * 0.9) * 0.4 },
  );
  painter.limb([1, y - 23], [2, y - 14], 1.4, 1.4, ribbon);
  painter.oval([-1.6, y - 25], 2.6, 1.7, 24, ribbon);
  painter.oval([4.2, y - 25], 2.6, 1.7, -24, ribbon);
  for (const x of [-9.4, 9.4]) {
    for (const v of [-13.4, -3]) painter.oval([x, y + v], 0.9, 0.9, 0, gold, { shadow: false });
  }
  return painter.outline();
}

/** An old stone with a crystal above it. power: 0 = asleep, 1 = awake. phase: 0 to 1 of a cycle. */
export function waystone(power, phase) {
  const awake = power > 0;
  const painter = new Painter(72, 100, 36, 94);
  painter.oval([0, -3], 20, 5, 0, stone, { light: () => -0.06 });
  painter.oval([0, -6], 16, 4.4, 0, stone);
  painter.shape(
    [
      [-10, -7],
      [-12, -30],
      [-9, -50],
      [-3, -57],
      [6, -54],
      [10, -44],
      [11, -24],
      [9, -7],
    ],
    stone,
    { bevel: 6, folds: (x, y) => Math.sin(y * 0.5 + x * 0.3) * 0.14 },
  );
  for (const [x, y, r] of [
    [-10, -9, 4],
    [-5, -7, 4.4],
    [9, -10, 3.4],
    [-8, -51, 3.6],
    [-2, -56, 3],
  ]) {
    painter.oval([x, y], r * 1.3, r * 0.75, 0, moss);
  }
  // Runes: a star over a road
  const rune = (points) => painter.line(points, awake ? RUNE.awake : RUNE.asleep, { width: 1.6 });
  rune([
    [0, -47],
    [0, -33],
  ]);
  rune([
    [-6, -40],
    [6, -40],
  ]);
  rune([
    [-4, -44.5],
    [4, -35.5],
  ]);
  rune([
    [4, -44.5],
    [-4, -35.5],
  ]);
  rune([
    [-4, -14],
    [3, -19],
    [-2, -24],
    [4, -29],
  ]);
  const lift = awake ? 10 + Math.sin(phase * 2 * Math.PI) * 2.2 : 0;
  const colours = awake ? '1c5ca8 3498e0 6cd4fc c0f8ff ffffff' : '262a4c 3c4470 5a6494 8490b4';
  const y = -62 - lift;
  painter.shape(
    [
      [0, y - 12],
      [6.4, y - 2],
      [0, y + 9],
      [-6.4, y - 2],
    ],
    crystal(colours),
    { bevel: 4.4, tilt: [Math.sin(phase * 2 * Math.PI) * 0.4, 0] },
  );
  const edges = awake ? ['#ffffff', '#b8f8ff'] : ['#8490b4', '#5a6494'];
  painter.line(
    [
      [0, y - 11],
      [-1.4, y - 2],
      [0, y + 8],
    ],
    edges.map(rgb),
  );
  return painter.outline();
}

/** Round bottle for HP, tall one for MP. */
export function potion(kind, size) {
  const k = size / 32;
  const painter = new Painter(size, size, size / 2, size - 3 * k);
  const p = (x, y) => [x * k, y * k];
  const [colours, tall] =
    kind === 'sunpetal'
      ? ['5c1430 a02440 e04c4c ff8c5c ffd48c fff4d0', false]
      : ['141c5c 2440a0 3c78dc 68b4fc b0e4ff f4fcff', true];
  const liquid = material(colours, { shine: 0.9, ambient: 0.36 });
  if (tall) {
    painter.limb(p(0, -5), p(0, -13), 7 * k, 5.4 * k, liquid);
    painter.shape([p(-3, -14), p(0, -20), p(3, -14), p(0, -9)], white, {
      bevel: 2 * k,
      shadow: false,
      light: () => 0.2,
    });
  } else {
    painter.oval(p(0, -8.4), 9.4 * k, 8.6 * k, 0, liquid);
    for (const angle of [0, 60, 120])
      painter.oval(p(0, -8), 5 * k, 1.5 * k, angle, white, { shadow: false, light: () => 0.1 });
    painter.oval(p(0, -8), 1.6 * k, 1.6 * k, 0, gold, { shadow: false });
  }
  painter.oval(p(-4.4, -12), 1.6 * k, 2.4 * k, 30, white, { shadow: false, light: () => 0.4 });
  painter.limb(p(0, -18), p(0, -22), 3 * k, 2.8 * k, white);
  painter.line([p(-3.4, -18), p(3.4, -18)], GOLD_LINE, { width: 1.6 * k });
  painter.limb(p(0, -24), p(0, -26), 2.6 * k, 2.4 * k, wood);
  return painter.outline();
}

/** Over the head of someone with a task ("!") or who waits for the answer ("?"). */
export function questMark(kind) {
  const painter = new Painter(14, 20, 7, 18);
  if (kind === 'new') {
    painter.limb([0, -15], [0, -7.6], 2.7, 1.7, gold, { light: () => 0.2 });
  } else {
    painter.strand(
      [
        [-3.4, -12],
        [-2, -15.6],
        [3, -15],
        [2.4, -10.4],
        [0, -7],
      ],
      [1.8, 1.9, 1.9, 1.8, 1.7],
      gold,
      { light: () => 0.2 },
    );
  }
  painter.oval([0, -2.4], 2, 2, 0, gold, { light: () => 0.2 });
  return painter.outline();
}
