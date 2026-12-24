// Puddle Puff: a round drop of well water with two bubble ears and a face that turns with it.
import { material, Painter, rgb } from '../render/paint.mjs';
import { FOOT_X, FOOT_Y, HEIGHT, viewOf, WIDTH } from './view.mjs';

const jelly = material('1c4a8c 2470b4 38a0d8 66ccf0 a4ecfc e4fdff', { shine: 0.7, ambient: 0.3 });
const bubble = material('3a92cc 74d0f0 b8f2ff ffffff', { shine: 0.8, ambient: 0.55 });
const leaf = material('1d5a34 2f8a42 5cc058 a6ec7c', { ambient: 0.45 });

export const id = 'puddle-puff';

/** wide, high: 1 = normal. up: how far above the ground. */
function draw(direction, { wide = 1, high = 1, up = 0, face = 'calm', melt = 0 }) {
  const painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
  const view = viewOf(direction);
  const [rx, ry] = [13.5 * wide, 11 * high];
  const cy = -ry * 0.86 - up;
  const ears = () => {
    for (const side of [-1, 1]) {
      const [x, y] = view.at([side * 7.4 * wide, 0, -2]);
      const top = [x, cy - ry * 0.82 + y * 0.6];
      painter.oval(top, 4.1, 4.4 * high, side * 14, bubble);
    }
  };
  if (melt < 0.5) ears();
  const body = painter.oval([0, cy], rx, ry, 0, jelly, {
    cut: (u, v) => v > 0.86 - 0.05 * Math.cos(u * 5),
    // Light falls through: the bottom glows
    light: (u, v) => 0.16 * Math.max(0, v) + (Math.hypot(u + 0.42, v + 0.5) < 0.2 ? 0.5 : 0),
  });
  if (melt < 0.5) {
    const sprout = view.at([0, 0, -1]);
    const [x, y] = [sprout[0], cy - ry - 0.4];
    painter.limb([x, y + 1.4], [x, y - 2.4], 0.8, 0.7, leaf);
    painter.oval([x - 2.8, y - 3.4], 3, 1.7, 24, leaf);
    painter.oval([x + 2.8, y - 3.4], 3, 1.7, -24, leaf);
  }
  if (view.fy > -0.5) {
    const key = {
      d: rgb('#1c2450'),
      w: rgb('#ffffff'),
      p: rgb('#ff9cc0'),
      M: rgb('#1c2450'),
      r: rgb('#ff7890'),
    };
    const eyes = {
      calm: [
        ['.dd.', 'dwdd', 'dddd', '.dd.'],
        ['.d.', 'dwd', 'ddd', '.d.'],
      ],
      angry: [
        ['d...', 'ddd.', 'dwdd', '.dd.'],
        ['d..', 'ddd', 'dwd', '.d.'],
      ],
      hurt: [
        ['d...', '.dd.', 'd...'],
        ['d..', '.d.', 'd..'],
      ],
      happy: [
        ['.dd.', 'd..d'],
        ['.d.', 'd.d'],
      ],
    }[face];
    const place = (around, height) => {
      const [x, z] = [Math.sin(around), Math.cos(around)];
      const near = view.fx * x + view.fy * z;
      return [(-view.fy * x + view.fx * z) * rx * 0.94, cy - height * ry + near * ry * 0.24, near];
    };
    const put = (rows, [x, y, near], mirror) => {
      if (near < 0.1) return;
      const art = mirror ? rows.map((r) => [...r].reverse().join('')) : rows;
      painter.stamp(art, Math.round(x - art[0].length / 2), Math.round(y - art.length / 2), key, {
        onlyOver: [body],
      });
    };
    for (const side of [-1, 1]) {
      const at = place(side * 0.5, 0.06);
      // side 1 = its right hand, which is on the left when it looks at the camera
      put(eyes[at[2] > 0.62 ? 0 : 1], at, side === -1);
      const cheek = place(side * 0.88, -0.26);
      put(cheek[2] > 0.5 ? ['ppp', 'ppp'] : ['pp', 'pp'], cheek, false);
    }
    const mouth = {
      calm: ['M.M', '.M.'],
      angry: ['.MM.', 'MrrM', 'MrrM'],
      hurt: ['MMM', 'MrM', '.M.'],
      happy: ['MMMM', '.rr.'],
    }[face];
    put(mouth, place(0, -0.24), false);
  }
  return painter.outline(0.5);
}

const TAU = Math.PI * 2;
const clip = (count, frameRate, pose) => ({
  count,
  frameRate,
  draw: (direction, i) => draw(direction, pose(i, count)),
});
export const clips = {
  idle: clip(6, 7, (i, n) => {
    const s = Math.sin((i / n) * TAU) * 0.06;
    return { wide: 1 + s, high: 1 - s };
  }),
  hop: clip(6, 10, (i) => ({
    wide: [1.14, 0.94, 0.92, 0.94, 1.04, 1.12][i],
    high: [0.8, 1.12, 1.08, 1.06, 0.98, 0.86][i],
    up: [0, 4, 8, 7, 3, 0][i],
  })),
  windup: clip(4, 7, (i) => ({
    wide: 1.12 + i * 0.04,
    high: 0.8 - i * 0.05 + (i % 2) * 0.03,
    face: 'angry',
  })),
  // The game lifts it in an arc, so there is no height here
  leap: clip(2, 8, (i) => ({ wide: [0.86, 0.94][i], high: [1.2, 1.08][i], face: 'angry' })),
  hurt: clip(1, null, () => ({ wide: 1.16, high: 0.84, face: 'hurt' })),
  defeated: clip(5, 12, (i) => ({
    wide: [1.2, 1.35, 1.5, 1.6, 1.66][i],
    high: [0.74, 0.52, 0.34, 0.2, 0.12][i],
    face: 'hurt',
    melt: i > 1 ? 1 : 0,
  })),
};
