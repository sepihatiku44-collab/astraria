// Thornling Captain: a walking briar. Bark body, thorny vines for arms, moss, and a flower crown.
import { material, Painter, rgb } from '../render/paint.mjs';
import { add, mix, polar } from '../render/skeleton.mjs';

const bark = material('1c1018 37202a 5a3638 7e5244 a87c5c d4ac80', { ambient: 0.24 });
const vine = material('0c1c1a 17382c 285c38 458444 74ac50 b0d470', { ambient: 0.26 });
const thorn = material('4c1c34 84304c c05c64 eca078 fcdca8', { shine: 0.5 });
const moss = material('24340c 41581a 688428 9cb03c d4d868 f4f4a4', { ambient: 0.3 });
const petal = material('400a2c 7c144c b82a68 e4588c f89cb8 ffdce8', { ambient: 0.34 });
const heart = material('8c4414 d88824 ffc848 fff0a0', { ambient: 0.5 });
const glow = ['#fff6b0', '#ffc040', '#f07028'].map(rgb);

export const [WIDTH, HEIGHT, FOOT_X, FOOT_Y] = [180, 130, 80, 112];

/**
 * squash: lower and wider. lean: pixels that the top goes forward. arms: [angle, reach] for near and
 * far. feet: [x, y] for near and far. open: the flower, 0 closed to 1. fall: 0 to 1, it breaks apart.
 */
const REST = {
  squash: 0,
  lean: 0,
  y: 0,
  near: [62, 25],
  far: [30, 24],
  feet: [
    [-9, 0],
    [11, 0],
  ],
  open: 0.5,
  eyes: 'open',
  fall: 0,
};

export function drawThornling(change) {
  const pose = { ...REST, ...change };
  const painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
  const { squash, lean, fall } = pose;
  const ground = pose.y;
  const height = 44 - squash;
  const wide = 17 + squash * 0.5;
  const hip = [0, ground - 9];
  const top = [lean, ground - height];
  const at = (u, t) => add(mix(hip, top, t), [u, 0]);

  drawArm(painter, at(wide * 0.62, 0.7), pose.far, false);
  pose.feet.forEach(([x, y], index) => {
    const near = index === 0;
    const light = () => (near ? 0 : -0.14);
    painter.limb(add(hip, [near ? -7 : 8, 2]), [x, y - 4], 5.5, 4.6, bark, { light });
    painter.strand(
      [
        [x - 6, y - 1],
        [x, y - 5],
        [x + 8, y - 1],
      ],
      [2, 4, 2],
      bark,
      { light },
    );
  });
  // Body: twisted wood, with vines around it
  painter.shape(
    [
      at(-wide, 0.1),
      at(-wide * 1.06, 0.45),
      at(-wide * 0.8, 0.85),
      at(-4, 1.04),
      at(8, 1.02),
      at(wide * 0.86, 0.8),
      at(wide, 0.42),
      at(wide * 0.8, 0.02),
      at(0, -0.12),
    ],
    bark,
    { bevel: 9, folds: (x, y) => Math.sin(x * 0.62 + Math.sin(y * 0.2) * 1.8) * 0.42 },
  );
  for (const [from, to, sag] of [
    [0.2, 0.42, -3],
    [0.62, 0.36, 4],
  ]) {
    painter.strand(
      [at(-wide, from), at(-wide * 0.3, from + 0.02), at(wide * 0.4, to), at(wide, to + 0.05)],
      [2, 2.6, 2.4, 1.6],
      vine,
    );
    for (const t of [-0.6, -0.1, 0.5]) {
      const root = add(at(wide * t, from + (to - from) * (t + 1) * 0.5), [0, -1]);
      painter.limb(root, add(root, [sag * 0.4, -4.6]), 1.5, 0.3, thorn);
    }
  }
  // Moss on the shoulders
  for (const [u, t, r] of [
    [-12, 0.9, 5.5],
    [-4, 1.02, 5],
    [6, 1.02, 4.6],
    [13, 0.86, 4.6],
  ]) {
    painter.oval(at(u, t), r * 1.2, r * 0.8, 0, moss, { light: () => 0.02 });
  }
  drawFace(painter, at, pose.eyes);
  drawFlower(painter, at(-1, 1.1), pose.open, lean);
  drawArm(painter, at(-wide * 0.72, 0.72), pose.near, true);
  const picture = painter.outline();
  return fall > 0 ? scatter(picture, fall) : picture;
}

/** A rope of vines with a thorny fist at its end. */
function drawArm(painter, shoulder, [angle, reach], near) {
  const light = () => (near ? 0.02 : -0.15);
  const hand = add(shoulder, polar(angle, reach));
  const elbow = add(mix(shoulder, hand, 0.5), polar(angle + 90, near ? 6 : 5));
  painter.strand([shoulder, elbow, hand], [4.4, 3.6, 4], vine, { light });
  for (const t of [0.3, 0.62]) {
    const root = mix(mix(shoulder, elbow, t), mix(elbow, hand, t), t);
    painter.limb(root, add(root, polar(angle - 90, 7)), 1.6, 0.3, thorn, { light });
  }
  painter.oval(hand, 7, 6.4, angle, bark, { light });
  for (const turn of [-64, -22, 20, 62]) {
    const root = add(hand, polar(angle + turn, 5));
    painter.limb(root, add(root, polar(angle + turn, 6.6)), 1.9, 0.3, thorn, { light });
  }
}

function drawFace(painter, at, eyes) {
  const [x, y] = at(6, 0.6);
  const hole = material('0c0810 160c18 201420', { ambient: 0.5 });
  painter.oval([x, y], 10.5, 7.4, 0, hole, { flat: 0.4 });
  const [bright, middle, dark] = glow;
  const rows = {
    open: ['oo....oo', 'yyo..oyy', 'yyy..yyy', '.yy..yy.'],
    wide: ['.yy..yy.', 'yyy..yyy', 'yyy..yyy', '.yy..yy.', '........', '..oooo..', '.o.oo.o.'],
    angry: ['oo....oo', '.yyooyy.', '.yyy.yyy', '........', '.o.oo.o.', '..oooo..'],
    shut: ['........', '........', 'ooo..ooo'],
    hurt: ['o.o..o.o', '.o....o.', 'o.o..o.o', '........', '..oooo..'],
  };
  const key = { y: bright, o: middle, d: dark };
  painter.stamp(rows[eyes], Math.round(x - 3), Math.round(y - 3), key);
}

/** The crown: a big flower on the top of the head. open = 1 shows all of it. */
function drawFlower(painter, center, open, lean) {
  const size = 9 + open * 5;
  const turn = lean * 1.5;
  painter.limb(add(center, [0, 5]), center, 2.4, 2, vine);
  for (const angle of [-158, -22, -128, -52, -90]) {
    const spread = -90 + (angle + 90) * (0.35 + open * 0.65) + turn;
    const tip = add(center, polar(spread, size));
    painter.limb(center, tip, 3.4, 4.2, petal);
    painter.limb(mix(center, tip, 0.5), tip, 1, 0.6, petal, { shadow: false, light: () => 0.3 });
  }
  if (open > 0.3) painter.oval(add(center, [0, -1]), 4, 3, 0, heart, { light: () => 0.2 });
  for (const angle of [200, -20]) {
    painter.limb(center, add(center, polar(angle, 11)), 2.4, 0.6, vine, { light: () => 0.12 });
  }
}

/** It falls apart: more and more pieces sink to the ground. */
function scatter(picture, fall) {
  const out = new picture.constructor(picture.width, picture.height);
  const PIECE = 7;
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (!picture.alpha(x, y)) continue;
      const [u, v] = [Math.floor(x / PIECE), Math.floor(y / PIECE)];
      const chance = ((u * 73 + v * 151) % 97) / 97;
      if (chance < fall * 1.25 - 0.35) continue;
      const drop = (fall * 1.2) ** 2 * (30 + chance * 40);
      const toX = Math.round(x + (x - FOOT_X) * fall * 0.55 + (chance - 0.5) * 16 * fall);
      const toY = Math.min(FOOT_Y - ((x + y) % 3), Math.round(y + drop));
      const at = (y * picture.width + x) * 4;
      out.set(toX, toY, picture.data.subarray(at, at + 3));
    }
  }
  return out;
}

const cycle = (count, pose) =>
  Array.from({ length: count }, (_, i) => pose((i / count) * 2 * Math.PI));

/** name: [frames per second, poses]. The names are those of the states in the rules. */
export const CLIPS = {
  idle: [
    7,
    cycle(8, (a) => ({
      squash: 1.5 + Math.sin(a) * 1.5,
      near: [64 + Math.sin(a) * 5, 25],
      far: [32 - Math.sin(a) * 5, 24],
      open: 0.5 + Math.sin(a) * 0.1,
    })),
  ],
  walk: [
    9,
    cycle(8, (a) => ({
      squash: 1.5 + Math.sin(a * 2) * 1.5,
      lean: 3,
      feet: [
        [-7 + Math.cos(a) * 9, -Math.max(0, Math.sin(a)) * 6],
        [9 - Math.cos(a) * 9, -Math.max(0, -Math.sin(a)) * 6],
      ],
      near: [70 - Math.cos(a) * 26, 25],
      far: [44 + Math.cos(a) * 26, 24],
    })),
  ],
  detect: [
    8,
    [
      { squash: -5, y: -3, eyes: 'wide', open: 1, near: [-40, 26], far: [-60, 26] },
      { squash: -3, eyes: 'angry', open: 1, near: [-30, 27], far: [-46, 27] },
      { squash: 4, eyes: 'angry', open: 0.8, near: [40, 25], far: [10, 25] },
    ],
  ],
  windup: [
    8,
    [
      { squash: 5, lean: -5, eyes: 'angry', open: 0.3, near: [-130, 22], far: [-110, 22] },
      { squash: 2, lean: -9, eyes: 'angry', open: 0.15, near: [-112, 29], far: [-96, 29] },
      { squash: -2, lean: -12, eyes: 'angry', open: 0.05, near: [-104, 32], far: [-90, 32] },
      { squash: -3, lean: -13, eyes: 'angry', open: 0, near: [-102, 33], far: [-88, 33] },
    ],
  ],
  attack: [
    14,
    [
      { squash: -2, lean: 8, y: -5, eyes: 'angry', open: 0.6, near: [-34, 34], far: [-24, 34] },
      { squash: 8, lean: 16, eyes: 'angry', open: 1, near: [24, 38], far: [18, 36] },
      { squash: 10, lean: 15, eyes: 'angry', open: 1, near: [30, 37], far: [24, 35] },
    ],
  ],
  recover: [
    4,
    [
      { squash: 10, lean: 12, eyes: 'shut', open: 0.8, near: [36, 34], far: [30, 32] },
      { squash: 9, lean: 8, eyes: 'hurt', open: 0.6, near: [48, 30], far: [34, 29] },
      { squash: 5, lean: 3, eyes: 'shut', open: 0.5, near: [58, 27], far: [32, 26] },
    ],
  ],
  hurt: [
    8,
    [
      { squash: 2, lean: -9, eyes: 'hurt', open: 1, near: [120, 24], far: [-20, 26] },
      { squash: 4, lean: -5, eyes: 'hurt', open: 0.8, near: [100, 24], far: [4, 25] },
    ],
  ],
  defeated: [
    8,
    Array.from({ length: 7 }, (_, i) => ({
      squash: 4 + i * 2.4,
      lean: -6 - i,
      eyes: i < 2 ? 'hurt' : 'shut',
      open: 1,
      near: [110 - i * 8, 24],
      far: [10 + i * 8, 24],
      fall: Math.max(0, (i - 1) / 5.6),
    })),
  ],
};
