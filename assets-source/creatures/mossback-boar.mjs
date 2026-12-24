// Mossback Boar: a round, grumpy boar that carries a small meadow on its back.
import { noise } from '../render/energy.mjs';
import { material, Painter, rgb } from '../render/paint.mjs';
import { FOOT_X, FOOT_Y, HEIGHT, viewOf, WIDTH } from './view.mjs';

const fur = material('3a2028 5e3432 88503e b07450 d49c6c f0c894', { ambient: 0.32 });
const mane = material('2a1822 46262c 6a3c38 8c5444', { ambient: 0.34 });
const moss = material('17503a 2c7a40 50a448 86cc58 c4ec84', { ambient: 0.34 });
const snout = material('8a4a50 c47870 eea890 ffd0b4', { ambient: 0.42 });
const tusk = material('a89480 e4d4b8 fffaec ffffff', { ambient: 0.5 });
const hoof = material('20141e 3a2630 5a3e44', { ambient: 0.4 });
const petal = material('c080a0 ffc8dc ffffff', { ambient: 0.6 });
const yolk = material('c87820 ffd050 fff0a0', { ambient: 0.6 });

export const id = 'mossback-boar';

/** low: how far the body goes down. nod: the head goes down. legs: a place in the step, 0 to 1. */
function draw(
  direction,
  { low = 0, nod = 0, legs = null, up = 0, face = 'calm', flat = 1, back = 0, size = 1 },
) {
  const painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
  const view = viewOf(direction);
  const parts = [];
  /** An egg around the body: half as wide (w), high (h) and long (l), at x, y, z. */
  const egg = ([x, y, z], w, h, l, mat, options = {}) => {
    const middle = [x, (y - low) * flat + up, z - back];
    const rx = Math.hypot(w * view.fy, l * view.fx);
    const deep = Math.hypot(w * view.fx, l * view.fy) * 0.4;
    parts.push({
      near: view.near(middle) + (options.front ?? 0),
      paint: () =>
        painter.oval(view.at(middle), rx, Math.hypot(h * flat, deep), options.angle ?? 0, mat, {
          shadow: options.shadow ?? true,
          ...(options.light && { light: options.light }),
        }),
    });
  };
  const hair = (u, v) => (noise(u * 7, v * 5, 3) - 0.5) * 0.24;
  for (const [n, x, z] of [
    [0, 6.6, 7],
    [1, -6.6, 7],
    [1, 6.6, -8],
    [0, -6.6, -8],
  ]) {
    const turn = legs === null ? null : (legs + n * 0.5) * Math.PI * 2;
    const [swing, lift] =
      turn === null ? [0, 0] : [Math.sin(turn) * 4, Math.max(0, Math.cos(turn)) * 3];
    egg([x, 5 + lift + low, z + swing], 3.3, 5, 3.3, fur, { front: -4 });
    egg([x, 1.6 + lift + low, z + swing], 3.1, 2.2, 3.3, hoof, { front: -4 });
  }
  egg([0, 14, -3], 12, 10.4, 15, fur, { light: hair });
  // The meadow: a blanket of moss with two flowers and a clover
  egg([0, 20.4, -4.4], 10.4, 6, 12.6, moss, {
    front: 1.5,
    light: (u, v) => (noise(u * 9, v * 8, 5) - 0.5) * 0.6,
  });
  for (const [x, z, r] of [
    [-5, 1, 1.5],
    [4.6, -9, 1.5],
    [5, 3, 1.1],
  ]) {
    const y = 26.4 - Math.abs(x) * 0.2;
    egg([x, y, z], 1.9 * r, 1.5 * r, 1.9 * r, petal, { front: 4 });
    egg([x, y + 1, z], 0.8 * r, 0.7 * r, 0.8 * r, yolk, { front: 5, shadow: false });
  }
  for (const [x, z] of [
    [-1.6, -5],
    [1.6, -5],
    [0, -7.4],
    [0, -3],
  ])
    egg([x, 27.6, z], 2, 1.7, 2, moss, { front: 4, light: () => 0.22 });
  egg([0, 13, -18.6], 1.6, 2.6, 2, mane);
  // The head
  const hy = 15 - nod;
  egg([0, hy, 10.6], 9.4, 8.6, 8, fur, { front: 1, light: hair });
  egg([0, hy + 7, 7.6], 4, 3.6, 5.4, mane, { front: 1.4 });
  for (const side of [-1, 1]) {
    egg([side * 7.4, hy + 7.4, 8.6], 2.9, 4, 1.7, fur, { angle: side * -24 * view.fy, front: 2 });
    egg([side * 7.2, hy + 7, 9.6], 1.4, 2.2, 1, snout, { front: 2.4, shadow: false });
    egg([side * 5, hy - 4.2, 17], 1.5, 3, 1.5, tusk, { angle: side * 16 * view.fy, front: 3 });
  }
  egg([0, hy - 2.6, 17.4], 5, 3.9, 3.2, snout, { front: 2.6 });
  parts.sort((a, b) => a.near - b.near);
  for (const { paint } of parts) paint();

  if (view.fy > -0.5) {
    const key = {
      d: rgb('#24121e'),
      w: rgb('#ffffff'),
      r: rgb('#ff7a50'),
      n: rgb('#6a2c3c'),
      p: rgb('#ff9c90'),
    };
    const spot = (x, y, z) => {
      const place = [x, (hy + y - low) * flat + up, z - back];
      return [...view.at(place), view.near([x, 0, z - 10.6])];
    };
    const eye = {
      calm: ['.dd', 'dwd', 'ddd', '.d.'],
      angry: ['dd..', '.ddd', '.dwr', '..d.'],
      hurt: ['d..', '.dd', 'd..'],
    }[face];
    const put = (rows, [x, y, near], least, mirror) => {
      if (near < least) return;
      const art = mirror ? rows.map((r) => [...r].reverse().join('')) : rows;
      painter.stamp(art, Math.round(x - art[0].length / 2), Math.round(y - art.length / 2), key);
    };
    for (const side of [-1, 1]) {
      put(eye, spot(side * 5.2, 2.6, 17), 0.6, side === -1);
      put(['pp'], spot(side * 7.4, -1.6, 15), 1.4, false);
      put(['n', 'n'], spot(side * 1.7, -2.6, 20.6), 0.4, false);
    }
  }
  if (size === 1) return painter.outline(0.5);
  // It goes away as a tuft of moss that gets smaller
  const tuft = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
  for (const [x, r] of [
    [-9, 7],
    [9, 7],
    [0, 9],
  ])
    tuft.oval([x * size, -r * size * 0.8], r * size, r * size * 0.86, 0, moss, {
      light: (u, v) => (noise(u * 7, v * 7, x + 20) - 0.5) * 0.5,
    });
  tuft.oval([0, -14 * size], 2.6 * size, 2.2 * size, 0, petal);
  return tuft.outline(0.5);
}

const TAU = Math.PI * 2;
const clip = (count, frameRate, pose) => ({
  count,
  frameRate,
  draw: (direction, i) => draw(direction, pose(i, count)),
});
export const clips = {
  idle: clip(6, 6, (i, n) => {
    const s = Math.sin((i / n) * TAU);
    return { low: 0.5 + s * 0.5, nod: 0.4 - s * 0.8 };
  }),
  hop: clip(6, 10, (i, n) => ({
    legs: i / n,
    up: [0, 1, 1, 0, 1, 1][i],
    nod: [0, 1, 1, 0, 1, 1][i],
  })),
  // It lowers its head and scrapes the ground
  windup: clip(4, 7, (i) => ({
    ...{ face: 'angry', nod: 3 + i * 0.7, low: 1.4 + i * 0.3, back: 1 + i },
    legs: [0, 0.25, 0, 0.25][i],
  })),
  leap: clip(4, 16, (i, n) => ({
    ...{ face: 'angry', nod: 3.6, legs: i / n, up: [0, 2, 3, 1][i], back: -2 },
  })),
  hurt: clip(1, null, () => ({ face: 'hurt', low: 1.6, nod: -1.6, back: 2 })),
  defeated: clip(
    5,
    12,
    (i) =>
      [
        { face: 'hurt', low: 3, flat: 0.86 },
        { face: 'hurt', low: 5, flat: 0.66 },
        { size: 0.99 },
        { size: 0.7 },
        { size: 0.36 },
      ][i],
  ),
};
