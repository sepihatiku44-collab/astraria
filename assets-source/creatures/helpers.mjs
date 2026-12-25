// Everybody who fights for a player: the spirits of the wells, and Bramble the fox.
import { noise } from '../render/energy.mjs';
import { material, Painter, rgb } from '../render/paint.mjs';
import { viewOf } from './view.mjs';

const TAU = Math.PI * 2;
const SMALL = [96, 84, 48, 66];
const WHALE = [208, 168, 104, 138];
const ELDER = [184, 156, 92, 124];

/**
 * A figure of eggs around a middle line, painted from back to front. x = its right hand side, y = up,
 * z = the way it looks.
 */
function figure([width, height, footX, footY], direction, { up = 0, back = 0, flat = 1 } = {}) {
  const painter = new Painter(width, height, footX, footY);
  const view = viewOf(direction);
  const parts = [];
  const place = ([x, y, z]) => [x, y * flat + up, z - back];
  const at = (p) => view.at(place(p));
  return {
    ...{ painter, view, at },
    /** Half as wide (w), high (h) and long (l). */
    egg(p, w, h, l, mat, { front = 0, angle = 0, shadow = true, light, cut } = {}) {
      const rx = Math.hypot(w * view.fy, l * view.fx);
      const deep = Math.hypot(w * view.fx, l * view.fy) * 0.4;
      parts.push({
        near: view.near(place(p)) + front,
        paint: () =>
          painter.oval(at(p), rx, Math.hypot(h * flat, deep), angle, mat, { shadow, light, cut }),
      });
    },
    /** A curve through places around the body. */
    strand(points, widths, mat, { front = 0, near = points[0], ...options } = {}) {
      parts.push({
        near: view.near(place(near)) + front,
        paint: () => painter.strand(points.map(at), widths, mat, options),
      });
    },
    add(p, paint, front = 0) {
      parts.push({ near: view.near(place(p)) + front, paint });
    },
    paint() {
      parts.sort((a, b) => a.near - b.near);
      for (const { paint } of parts) paint();
      parts.length = 0;
    },
    /** Pixels of a face. They are seen only from the side where they are. */
    stamp(rows, p, key, { least = 0.3, middle = 0, mirror = false } = {}) {
      if (view.near([p[0], 0, p[2] - middle]) < least) return;
      const art = mirror ? rows.map((r) => [...r].reverse().join('')) : rows;
      const [x, y] = at(p);
      const { scale } = painter;
      painter.stamp(art, x - art[0].length / 2 / scale, y - art.length / 2 / scale, key);
    },
  };
}
const fur =
  (seed, much = 0.26) =>
  (u, v) =>
    (noise(u * 7 + seed, v * 5, seed) - 0.5) * much;

const FACE = {
  d: rgb('#1c2038'),
  w: rgb('#ffffff'),
  p: rgb('#ffa0b8'),
  r: rgb('#f06078'),
  g: rgb('#ffe070'),
  s: rgb('#8ce8ff'),
};
const EYES = {
  calm: ['.dd.', 'dwwd', 'dwdd', 'dddd', '.dd.'],
  fierce: ['d...', 'ddd.', 'dwdd', 'dddd', '.dd.'],
  shut: ['....', 'd..d', '.dd.'],
};

// Dropling: a drop that stands on its own tip upside down, with a crown it is proud of
const aqua = material('0c4a5c 128a96 38c4bc 8ceed6 d4fff0 ffffff', { shine: 0.7, ambient: 0.36 });
const pearl = material('6c8cb4 a8d0e4 e0f8fc ffffff', { shine: 0.5, ambient: 0.55 });
const gold = material('6a3414 b86c1c f0b038 ffe27c fffbd8', { shine: 0.8, ambient: 0.4 });

function dropling(direction, { up = 4, wide = 1, high = 1, sway = 0, face = 'calm', spit = 0 }) {
  const it = figure(SMALL, direction, { up });
  const { view, painter } = it;
  const top = 9 + 9 * high;
  it.egg([0, 9, 0], 9 * wide, 8.6 * high, 9 * wide, aqua, {
    light: (u, v) => 0.2 * Math.max(0, v) + (Math.hypot(u + 0.4, v + 0.45) < 0.22 ? 0.5 : 0),
  });
  // The tip curls over
  it.strand(
    [
      [0, top - 5, 0],
      [sway * 0.4, top + 2, -1],
      [sway, top + 7, -3],
      [sway * 1.6 + 2, top + 9, -6],
    ],
    [6.4 * wide, 4.4, 2.6, 1.2],
    aqua,
    { near: [0, 0, 0], front: 0.5, shadow: false },
  );
  for (const side of [-1, 1]) {
    const lift = face === 'fierce' ? 4 : Math.abs(sway) * 0.6;
    it.strand(
      [
        [side * 7 * wide, 9, 0],
        [side * 12 * wide, 8 + lift, 0],
        [side * 14 * wide, 11 + lift, -2],
      ],
      [2.6, 2.4, 1],
      pearl,
      { near: [side * 9, 0, 1] },
    );
  }
  for (let n = 0; n < 7; n++) {
    const a = (n / 7) * TAU;
    it.egg([Math.sin(a) * 6.2, top - 1.6, Math.cos(a) * 6.2], 1.5, n % 2 ? 1.6 : 2.4, 1.5, gold, {
      front: 3,
    });
  }
  it.paint();
  if (view.fy > -0.5) {
    for (const side of [-1, 1]) {
      const eye = [side * 4.2, 10, 8 * wide];
      it.stamp(EYES[face], eye, FACE, { mirror: side === -1 });
      it.stamp(['pp'], [side * 6.6, 6.6, 6.4], FACE, { least: 0.6 });
    }
    it.stamp(spit ? ['.dd.', 'drrd', '.dd.'] : ['d.d', '.d.'], [0, 6.6, 9.6], FACE);
  }
  if (spit > 1) {
    const [x, y] = it.at([0, 7, 14]);
    painter.oval([x, y], 3, 3, 0, pearl);
  }
  return painter.outline(0.5);
}

// Drum Toad: as wide as a drum, with a lily pad for a hat
const toad = material('173c34 236a4a 3c9c58 74c868 b4ec84 ecffc0', { ambient: 0.34, shine: 0.2 });
const belly = material('8c6a4c c8a878 f0d8a4 fff4d0 ffffff', { ambient: 0.45 });
const pad = material('0c4a48 148070 34b48c 84e0a8 d0ffd0', { ambient: 0.4 });
const bloom = material('a04878 e88ab4 ffc8dc ffffff', { ambient: 0.55 });

function drumToad(direction, { up = 0, low = 0, wide = 1, arms = 0, face = 'calm', puff = 0 }) {
  const it = figure(SMALL, direction, { up });
  const { view, painter } = it;
  const h = 13 - low;
  for (const side of [-1, 1]) {
    // Big folded legs, and small hands on the drum
    it.egg([side * 13 * wide, 6 + low * 0.3 - up * 0.2, -4], 5.4, 6, 7, toad, { light: fur(3) });
    it.egg([side * 13.6 * wide, 1.8 - up * 0.3, 3], 5, 2, 5.4, toad, { front: 1 });
    it.egg([side * (10 - arms), 6 + arms * 1.8, 10], 2.6, 3.6, 2.8, toad, { front: 3 });
  }
  it.egg([0, h, 0], 14.6 * wide, 12 - low * 0.6, 13 * wide, toad, {
    light: (u, v) =>
      (noise(u * 4 + 7, v * 4, 2) > 0.66 ? 0.2 : 0) + (noise(u * 9, v * 9, 6) - 0.5) * 0.14,
  });
  it.egg([0, h - 3.4, 6 + puff], (11 + puff) * wide, 8.4 + puff - low * 0.4, 8.4, belly, {
    front: 1,
    light: (u, v) => (Math.abs(Math.hypot(u, v) - 0.72) < 0.07 ? -0.3 : 0),
  });
  for (const side of [-1, 1]) {
    it.egg([side * 7, h + 10.6, 4], 4.8, 5, 4.8, toad, { front: 2 });
    if (puff > 0)
      it.egg([side * 12, h - 0.4, 8], 3 + puff, 3 + puff, 3 + puff, bloom, { front: 3 });
  }
  it.egg([0, h + 14.4, -3], 11, 2, 9.4, pad, {
    front: 4,
    light: (u) => (Math.abs(Math.sin(Math.atan2(0.3, u) * 5)) < 0.2 ? -0.12 : 0.05),
  });
  for (const [x, z] of [
    [-1.8, -4],
    [1.8, -4],
    [0, -6],
    [0, -2],
  ])
    it.egg([x, h + 17.4, z], 2.2, 2.4, 2.2, bloom, { front: 6 });
  it.egg([0, h + 18.6, -4], 1.3, 1.3, 1.3, gold, { front: 8 });
  it.paint();
  if (view.fy > -0.5) {
    for (const side of [-1, 1]) {
      const eye = [side * 7, h + 10.6, 8.6];
      it.stamp(EYES[face], eye, FACE, { mirror: side === -1, middle: 4 });
      it.stamp(['ppp'], [side * 10, h + 4.2, 10], FACE, { least: 2 });
    }
    const mouth = puff ? ['.dddd.', 'drrrrd', '.dddd.'] : ['d......d', '.dddddd.'];
    it.stamp(mouth, [0, h + 4, 13], FACE, { least: 4 });
  }
  return painter.outline(0.5);
}

// Tidewhale: the oldest spirit of all wells. It never touches the ground
const deep = material('0c1444 162c74 2450a4 3c78c8 68a8e8 b4e0fc', { ambient: 0.22, shine: 0.3 });
const throat = material('5c78b0 90b4dc c4e0f4 ecfaff', { ambient: 0.36 });
const coral = material('8c2c50 d8587c ff94a4 ffd0cc ffffff', { ambient: 0.45 });

function tidewhale(
  direction,
  { up = 26, tail = 0, fins = 0, nod = 0, face = 'calm', spout = 0, open = 0 },
) {
  const it = figure(WHALE, direction, { up, back: 4 });
  const { view, painter } = it;
  const freckles = (u, v) => {
    const star = noise(u * 11 + 30, v * 11, 9);
    return (star > 0.8 ? 0.42 : 0) + (noise(u * 3, v * 3, 4) - 0.5) * 0.12;
  };
  // From the tail to the head
  for (const [z, y, w, h, l] of [
    [-44, 21 + tail * 1.5, 4, 4, 7],
    [-34, 20 + tail, 8, 7.4, 10],
    [-21, 20 + tail * 0.4, 14.4, 12.4, 14],
  ])
    it.egg([0, y, z], w, h, l, deep, { light: freckles, shadow: false });
  for (const side of [-1, 1]) {
    const [x, y] = [side * 13, 23 + tail * 2.4];
    it.strand(
      [
        [0, 21 + tail * 1.6, -47],
        [x * 0.6, y + 1, -53],
        [x * 1.4, y + 3, -58],
      ],
      [4, 5.6, 1.4],
      deep,
      { near: [0, 0, -46] },
    );
    it.strand(
      [
        [side * 18, 14, 2],
        [side * 31, 10 + fins * 7, -4],
        [side * 40, 11 + fins * 13, -13],
      ],
      [6, 6.6, 1.8],
      deep,
      { near: [side * 26, 0, 0] },
    );
  }
  it.egg([0, 21 - nod * 0.3, 0], 21, 18, 25, deep, { light: freckles, front: 2 });
  it.egg([0, 12 - nod - open * 2, 6], 17.4, 11.4 + open, 22, throat, {
    front: 3,
    light: (u) => (Math.abs(Math.sin(u * 13)) < 0.24 ? -0.24 : 0),
  });
  // A garden of coral on its back, and a crown of three pearls
  for (const [x, z, r] of [
    [-6, -10, 3.4],
    [5, -14, 4],
    [0, -4, 3],
    [8, -4, 2.6],
  ])
    it.egg([x, 38.6 - Math.abs(x) * 0.36 - Math.abs(z + 5) * 0.12, z], r, r * 0.9, r, coral, {
      front: 8,
      light: (u, v) => (noise(u * 6, v * 6, x + 20) - 0.5) * 0.6,
    });
  for (const [x, z] of [
    [-8, 9],
    [0, 12],
    [8, 9],
  ]) {
    it.egg([x, 36.4 - nod * 0.4, z], 2.6, 3, 2.6, gold, { front: 9 });
    it.egg([x, 39.4 - nod * 0.4, z], 1.8, 1.8, 1.8, pearl, { front: 10 });
  }
  if (spout > 0)
    for (const side of [-1, 0, 1])
      it.strand(
        [
          [0, 37, 1],
          [side * 4, 41 + spout * 7, 1 + side * 4],
          [side * 10, 40 + spout * 9, 1 + side * 9],
          [side * 14, 36 + spout * 5, 1 + side * 13],
        ],
        [2.4, 3, 2.8, 1.4],
        pearl,
        { near: [0, 0, 20], front: 10 },
      );
  it.paint();
  if (view.fy > -0.75) {
    const eyes = {
      calm: ['.ddddd.', 'ddwwddd', 'dwwwddd', 'ddwdddd', 'dddddsd', '.dssss.'],
      fierce: ['dd.....', 'dddddd.', 'dwwdddd', 'dwddddd', 'dddsssd', '.ddddd.'],
    }[face];
    for (const side of [-1, 1]) {
      const middle = 6;
      it.stamp(eyes, [side * 17.6, 18.4 - nod * 0.5, 17], FACE, {
        ...{ mirror: side === -1, middle, least: 1 },
      });
      it.stamp(['pppp', 'pppp'], [side * 16.4, 12.6 - nod * 0.6, 20], FACE, { middle, least: 7 });
    }
    const mouth = open
      ? ['.dddddddd.', 'drrrrrrrrd', 'drrrrrrrrd', '.dddddddd.']
      : ['d..........d', '.dd......dd.', '...dddddd...'];
    it.stamp(mouth, [0, 13.6 - nod, 27], FACE, { least: 14 });
  }
  return painter.outline(0.5);
}

// Bramble: a small fox with a leaf behind one ear. Elder Bramble is what sleeps inside
const coat = material('4a1a18 8c3a1c d06a28 f49c44 ffcc80 fff0c4', { ambient: 0.34 });
const bib = material('9c7468 d8bca4 fff0dc ffffff', { ambient: 0.48 });
const sock = material('24141c 40242c 64383c', { ambient: 0.4 });
const leaf = material('14442c 24783c 50b04c 98dc6c d8fc9c', { ambient: 0.42 });
const bark = material('2c1a1c 523028 80503a b07c54', { ambient: 0.4 });
const FOX_EYES = {
  calm: ['.dd', 'dwd', 'ddd', '.d.'],
  fierce: ['d..', 'ddd', 'dwd', '.d.'],
  shut: ['d.d', '.d.'],
};
const ELDER_EYES = {
  calm: ['..ddd.', '.dgggd', 'dgwggd', '.dggd.', '..dd..'],
  fierce: ['dd....', 'dgdd..', '.dwggd', '.dgggd', '..ddd.'],
};

function foxParts(it, { legs, low, nod, tail, bite, face, reach }, elder) {
  const { view } = it;
  for (const [n, x, z] of [
    [0, 4, 6],
    [1, -4, 6],
    [1, 4, -6],
    [0, -4, -6],
  ]) {
    const turn = legs === null ? null : (legs + n * 0.5) * TAU;
    const [swing, lift] =
      turn === null ? [0, 0] : [Math.sin(turn) * 4.4, Math.max(0, Math.cos(turn)) * 3];
    const ahead = z > 0 ? reach : -reach * 0.6;
    it.strand(
      [
        [x, 9 - low, z],
        [x, 5 + lift, z + swing * 0.6 + ahead * 0.5],
        [x, 1.6 + lift, z + swing + ahead],
      ],
      [2.8, 2, 1.8],
      sock,
      { near: [x, 0, z], front: -2 },
    );
  }
  it.egg([0, 11.4 - low, -1.4], 6, 5.6, 9.6, coat, { light: fur(2) });
  it.egg([0, 10.4 - low, 6], 5, 5.4, 4.4, bib, { front: 0.6, light: fur(8) });
  // The tail is as big as the fox
  const wag = Math.sin(tail * TAU) * 4;
  const root = [0, 12 - low, -10];
  const curve = [root, [wag * 0.6, 15, -16], [wag * 1.2, 22, -19], [wag * 1.6, 28, -16]];
  it.strand(curve, [2.4, 5, 6, 3.6], coat, {
    near: [0, 0, -15],
    light: (t, u) => fur(5)(u, t * 3),
  });
  it.strand([curve[2], curve[3], [wag * 1.7, 30.4, -14]], [4.6, 4, 1], bib, {
    ...{ near: [0, 0, -15], front: 0.4, shadow: false },
  });
  const [hy, hz] = [18 - low - nod, 10 + bite];
  it.egg([0, hy, hz], 7.6, 6.8, 6.6, coat, { front: 2, light: fur(11, 0.18) });
  for (const side of [-1, 1]) {
    const ear = [
      [side * 4.4, hy + 4, hz - 1],
      [side * 6, hy + 9, hz - 1.6],
      [side * 6.8, hy + 13, hz - 2.4],
    ];
    it.strand(ear, [3.6, 2.8, 0.7], coat, { near: [side * 5, 0, hz - 1], front: 2.6 });
    it.strand(
      [ear[0], ear[1], ear[2]].map(([x, y, z]) => [x, y - 0.8, z + 1.4]),
      [1.9, 1.4, 0.4],
      view.fy > -0.2 ? bib : sock,
      { near: [side * 5, 0, hz], front: 2.8, shadow: false },
    );
    it.egg([side * 4.6, hy - 2, hz + 3], 3.4, 3.2, 3.4, bib, { front: 3, shadow: false });
  }
  it.egg([0, hy - 2.4, hz + 6], 2.8, 2.3, 3.4, bib, { front: 3.4 });
  it.egg([0, hy - 1.2, hz + 9], 1.3, 1.1, 1, sock, { front: 4, shadow: false });
  if (elder) {
    // A mantle of moss, and antlers of wood that are in bloom
    it.egg([0, 15.4 - low, 0], 6.4, 4.4, 9, leaf, { front: 1, light: fur(17, 0.6) });
    for (const [x, z] of [
      [-3, -3],
      [3, 1],
      [-2, 4],
      [2, -6],
    ])
      it.egg([x, 19 - low, z], 1.4, 1.2, 1.4, bloom, { front: 4 });
    for (const side of [-1, 1]) {
      const stem = [
        [side * 2.6, hy + 5, hz - 2],
        [side * 6, hy + 12, hz - 5],
        [side * 12, hy + 17, hz - 10],
        [side * 13, hy + 23, hz - 13],
      ];
      it.strand(stem, [1.6, 1.3, 1, 0.6], bark, { near: [side * 4, 0, hz - 2], front: 4 });
      it.strand(
        [stem[1], [side * 5, hy + 18, hz - 1], [side * 6, hy + 22, hz + 3]],
        [1.1, 0.9, 0.5],
        bark,
        {
          near: [side * 4, 0, hz - 2],
          front: 4,
        },
      );
      for (const [x, y, z, r, mat] of [
        [13, 23.6, -13, 2, leaf],
        [6, 22.6, 3, 1.9, bloom],
        [10, 16.4, -8, 1.7, leaf],
        [14.4, 20, -11, 1.5, bloom],
      ])
        it.egg([side * x, hy + y, hz + z], r, r, r, mat, { front: 6 });
    }
  } else {
    it.strand(
      [
        [-4, hy + 5.4, hz + 1],
        [-8, hy + 8, hz + 1],
        [-11, hy + 7, hz],
      ],
      [1.2, 2.2, 0.6],
      leaf,
      { near: [-6, 0, hz], front: 5 },
    );
    it.egg([0, 13.4 - low, 7], 5.4, 1.7, 4.6, leaf, { front: 1.4 });
  }
  it.paint();
  if (view.fy <= -0.5) return;
  const eyes = (elder ? ELDER_EYES : FOX_EYES)[face];
  for (const side of [-1, 1])
    it.stamp(eyes, [side * 3.9, hy + 0.6, hz + 6], FACE, { mirror: side === -1, middle: hz });
  if (bite > 2)
    it.stamp(elder ? ['dddddd', 'wrrrrw', '.rrrr.'] : ['ddd', 'rrr'], [0, hy - 4.6, hz + 8], FACE, {
      middle: hz,
      least: 3,
    });
}

const CALM = { legs: null, low: 0, nod: 0, tail: 0, bite: 0, face: 'calm', reach: 0 };
function fox(direction, { up = 0, back = 0, ...pose }) {
  const it = figure(SMALL, direction, { up, back });
  foxParts(it, { ...CALM, ...pose }, false);
  return it.painter.outline(0.5);
}
function elderFox(direction, { up = 0, back = 0, ...pose }) {
  const it = figure(ELDER, direction, { up, back });
  it.painter.zoom(1.95, [0, 0], () => foxParts(it, { ...CALM, ...pose }, true));
  return it.painter.outline(0.5);
}

const clip = (draw, count, frameRate, pose) => ({
  count,
  frameRate,
  draw: (direction, i) => draw(direction, pose(i, i / count)),
});
const wave = (t) => Math.sin(t * TAU);

const foxClips = (draw) => ({
  idle: clip(draw, 6, 7, (_, t) => ({ tail: t, nod: wave(t) * 0.5, low: 0.2 - wave(t) * 0.2 })),
  hop: clip(draw, 6, 14, (i, t) => ({
    ...{ legs: t, tail: t, nod: [0, 0.8, 1, 0, 0.8, 1][i] },
    up: [0, 1.4, 1.8, 0, 1.4, 1.8][i],
  })),
  // 2 frames of crouching, a jump with open jaws, and back again
  strike: clip(draw, 6, null, (i) => ({
    face: i < 5 ? 'fierce' : 'calm',
    ...{ low: [2, 3.4, 0, 0, 1, 0.4][i], nod: [1, 2, -1.4, 0.6, 1, 0][i] },
    ...{ bite: [0, -1, 3, 4, 1, 0][i], back: [1, 3, -3, -4, -1, 0][i] },
    ...{ up: [0, 0, 5, 3, 0, 0][i], reach: [0, 0, 6, 4, 1, 0][i], tail: i * 0.3 },
  })),
});

/** Each has the clips idle, hop and strike. In a strike 3 frames come before the blow. */
export const helpers = [
  {
    ...{ id: 'dropling', size: SMALL },
    clips: {
      idle: clip(dropling, 6, 7, (_, t) => ({
        ...{ up: 5 + wave(t) * 1.6, sway: wave(t + 0.2) * 1.4 },
        ...{ wide: 1 - wave(t) * 0.04, high: 1 + wave(t) * 0.04 },
      })),
      hop: clip(dropling, 6, 11, (_, t) => ({
        ...{ up: 6 + wave(t) * 2.4, sway: wave(t) * 3 },
        ...{ wide: 0.94 + wave(t) * 0.06, high: 1.06 - wave(t) * 0.06 },
      })),
      strike: clip(dropling, 6, null, (i) => ({
        ...{ up: [5, 6, 7, 4, 4, 5][i], wide: [1.06, 1.16, 1.24, 0.86, 0.94, 1][i] },
        ...{ high: [0.96, 0.92, 0.88, 1.12, 1.04, 1][i], spit: [0, 0, 1, 2, 1, 0][i] },
        ...{ sway: [0, -2, -4, 4, 2, 0][i], face: i < 5 ? 'fierce' : 'calm' },
      })),
    },
  },
  {
    ...{ id: 'drum-toad', size: SMALL },
    clips: {
      idle: clip(drumToad, 6, 6, (_, t) => ({
        low: 0.6 + wave(t) * 0.6,
        wide: 1 + wave(t) * 0.02,
      })),
      hop: clip(drumToad, 6, 10, (i) => ({
        ...{ up: [0, 3, 7, 7, 3, 0][i], low: [2.4, 0, 0, 0, 0, 2][i] },
        wide: [1.05, 0.97, 0.95, 0.95, 0.98, 1.04][i],
      })),
      strike: clip(drumToad, 6, null, (i) => ({
        ...{ up: [0, 7, 15, 0, 0, 0][i], low: [4, 0, 0, 4.6, 2.4, 0.6][i] },
        ...{ puff: [1, 2, 3, 2, 1, 0][i], arms: [0, 3, 4, -1, 0, 0][i] },
        ...{ wide: [1.08, 0.94, 0.94, 1.18, 1.08, 1][i], face: i < 5 ? 'fierce' : 'calm' },
      })),
    },
  },
  {
    ...{ id: 'tidewhale', size: WHALE },
    clips: {
      idle: clip(tidewhale, 8, 7, (_, t) => ({
        ...{ up: 25 + wave(t) * 2.4, tail: wave(t + 0.3) * 3, fins: wave(t) * 0.6 },
      })),
      hop: clip(tidewhale, 8, 9, (_, t) => ({
        ...{ up: 26 + wave(t) * 2, tail: wave(t + 0.3) * 5, fins: wave(t), nod: wave(t) },
      })),
      strike: clip(tidewhale, 6, null, (i) => ({
        ...{ up: [24, 27, 32, 24, 24, 25][i], tail: [2, 4, 6, -6, -3, 0][i] },
        ...{ fins: [-0.4, 0.6, 1.2, -1, -0.5, 0][i], nod: [1, -1, -3, 4, 2, 0][i] },
        ...{ spout: [0, 0, 1, 2, 1.4, 0][i], open: [0, 1, 1, 1, 0, 0][i] },
        face: i < 4 ? 'fierce' : 'calm',
      })),
    },
  },
  { id: 'bramble-fox', size: SMALL, clips: foxClips(fox) },
  { id: 'elder-bramble', size: ELDER, clips: foxClips(elderFox) },
];
