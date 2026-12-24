// Arcanist: silver hair, a big witch hat, a purple coat with gold, a staff and a book.
import { rgb } from '../render/paint.mjs';
import { createChain, add, local, polar } from '../render/skeleton.mjs';
import { drawArm, drawLeg, drawPanel, ring } from './body.mjs';
import { drawFace } from './head.mjs';
import {
  darkCloth,
  darkLeather,
  gold,
  GOLD_LINE,
  leather,
  purpleCloth,
  silverHair,
  white,
} from './materials.mjs';
import { HEAD_SIZE, WEAPON_SIZE } from './proportions.mjs';

const LEG = { upper: darkCloth, lower: darkCloth, boot: darkLeather, top: 0.3 };
const ARM = {
  upper: purpleCloth,
  lower: purpleCloth,
  hand: darkLeather,
  sizes: [2.9, 2.8, 2.6, 2],
};

/** What the player may change. The names are those of materials.mjs. */
export const changeable = {
  hair: 'silverHair',
  skin: 'skin',
  eyes: '#b46cff',
  outfit: 'purpleCloth',
};

export function createCloth() {
  const coat = { count: 6, length: 25, stiff: 0.12 };
  return {
    back: createChain({ ...coat, rest: 106 }),
    middle: createChain({ ...coat, rest: 90 }),
    front: createChain({ ...coat, length: 22, rest: 74 }),
    tip: createChain({ count: 4, length: 8, stiff: 0.5, gravity: 0.7, rest: 200 }),
    gem: createChain({ count: 3, length: 9, stiff: 0.05, rest: 90 }),
  };
}

export function swing(cloth, bones, wind, repeats) {
  const { spine, pose } = bones;
  const hat = local(bones.head, bones.headAngle);
  return {
    back: cloth.back(spine(-5, -6), pose.lean, wind, repeats),
    middle: cloth.middle(spine(0, -4), pose.lean, wind, repeats),
    front: cloth.front(spine(5, -5), pose.lean, wind, repeats),
    tip: cloth.tip(hat(-3, -21), bones.headAngle, wind, repeats),
    gem: cloth.gem(hat(-10.5, -9.4), 0, wind, repeats),
  };
}

export function draw(painter, bones, cloth, { expression = 'calm', prop = 'book' } = {}) {
  const { spine, near, far, nearLeg, farLeg, pose } = bones;
  drawPanel(painter, cloth.back, cloth.front, purpleCloth, {
    flare: [-0.7, 0.3],
    light: -0.12,
    width: [8, 14],
  });
  drawArm(painter, far, false, ARM);
  if (prop === 'book')
    painter.zoom(WEAPON_SIZE, far.hand, () => drawBook(painter, far.hand, pose.other));
  drawLeg(painter, farLeg, false, LEG);
  drawLeg(painter, nearLeg, true, LEG);
  for (const leg of [farLeg, nearLeg]) ring(painter, leg.knee, leg.ankle, 0.42, 2.8);

  // White shirt, then the open coat over it
  painter.shape(
    [spine(-5, -15), spine(5.4, -15), spine(6, -4), spine(6.6, 5), spine(-5, 5), spine(-6, -4)],
    white,
    {
      bevel: 4,
      folds: (x) => Math.sin(x * 1.4) * 0.25,
    },
  );
  drawPanel(painter, cloth.back, cloth.middle, purpleCloth, {
    flare: [-0.6, -0.35],
    trim: GOLD_LINE,
    width: [5, 9],
  });
  drawPanel(
    painter,
    cloth.front.map(([x, y]) => [x - 0.4, y]),
    cloth.front.map(([x, y], i) => [x + 2.6 + i * 0.15, y]),
    purpleCloth,
    { trim: GOLD_LINE },
  );
  const coat = painter.shape(
    [
      spine(-6.4, -15.6),
      spine(1.4, -16.4),
      spine(0.4, -9),
      spine(1.4, -2.6),
      spine(-5.4, -2.6),
      spine(-6.4, -9),
    ],
    purpleCloth,
    { bevel: 4 },
  );
  painter.line([spine(1, -16), spine(-0.4, -9), spine(0.8, -3)], GOLD_LINE, { over: [coat] });
  painter.shape([spine(4, -16), spine(7, -14), spine(7, -3), spine(4.6, -3)], purpleCloth, {
    bevel: 2,
  });
  painter.limb(spine(-5, -2.6), spine(6, -2.6), 1.4, 1.4, leather);
  painter.oval(spine(2, -2.6), 1.5, 1.5, 0, gold);
  // Two small bottles on the belt
  painter.limb(spine(-3.6, 0), spine(-3.8, 2.6), 1.5, 1.7, purpleCloth, { light: () => 0.45 });
  painter.limb(spine(-0.4, 0), spine(-0.5, 2.2), 1.4, 1.5, silverHair, { light: () => 0.1 });
  // Short cape around the shoulders
  painter.shape(
    [
      spine(-7.6, -9.4),
      spine(-6.4, -15.4),
      spine(-1, -17.6),
      spine(4.6, -17),
      spine(8, -13.4),
      spine(8, -10),
      spine(2, -12),
    ],
    purpleCloth,
    { bevel: 3 },
  );
  painter.line([spine(-7, -10.2), spine(2, -12.6), spine(7.6, -10.4)], GOLD_LINE);
  painter.oval(spine(2.4, -14.4), 1.7, 1.7, 0, purpleCloth, { light: () => 0.5 });

  // Behind the head, so it never hides the face
  if (prop !== 'none')
    painter.zoom(WEAPON_SIZE, near.hand, () => drawStaff(painter, near.hand, pose.weapon));
  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, cloth, expression));
  drawArm(painter, near, true, ARM);
  ring(painter, near.elbow, near.hand, 0.72, 2.7);
}

function drawBook(painter, hand, angle) {
  const at = local(add(hand, [2.4, -3.4]), angle);
  painter.shape(
    [at(-5, -4.4), at(0, -3), at(5, -4.4), at(5, 3.6), at(0, 5), at(-5, 3.6)],
    purpleCloth,
    { bevel: 1.4 },
  );
  painter.shape([at(-4.4, -4.8), at(0, -3.4), at(0, 3.8), at(-4.4, 2.6)], white, {
    bevel: 1,
    light: () => 0.1,
  });
  painter.shape([at(4.4, -4.8), at(0, -3.4), at(0, 3.8), at(4.4, 2.6)], white, {
    bevel: 1,
    light: () => -0.12,
  });
  for (const v of [-2.4, -0.6, 1.2]) painter.line([at(-3.6, v - 0.6), at(-1, v)], [rgb('#9a7ad8')]);
}

export function drawStaff(painter, hand, angle) {
  const at = local(hand, angle);
  painter.limb(at(-17, 0), at(19, 0), 1, 1.2, gold);
  painter.limb(at(-8, 0), at(6, 0), 1.1, 1.1, darkLeather, { shadow: false });
  painter.oval(at(-17.4, 0), 1.4, 1.4, 0, gold);
  painter.oval(at(24, 0), 6.2, 6.2, 0, gold, { cut: (u, v) => u * u + v * v < 0.5 });
  painter.oval(at(24, 0), 3.4, 3.4, 0, purpleCloth, { light: (u, v) => 0.5 - (u + v) * 0.12 });
  for (const turn of [0, 72, 144, 216, 288]) {
    const spike = add(at(24, 0), polar(angle + turn, 6));
    painter.limb(spike, add(spike, polar(angle + turn, 2.6)), 1.1, 0.4, gold);
  }
}

function drawHead(painter, bones, cloth, expression) {
  const turn = bones.headAngle;
  const at = local(bones.head, turn);
  const h = (list, widths, options) =>
    painter.strand(
      list.map(([u, v]) => at(u, v)),
      widths,
      silverHair,
      options,
    );
  painter.oval(at(-1.4, -8), 7, 6.8, turn, silverHair, { light: () => -0.14 });
  h(
    [
      [-5, -7],
      [-7.4, -4],
      [-9, -2.6],
    ],
    [2.6, 1.7, 0.3],
  );
  h(
    [
      [-4.4, -5],
      [-5.6, -1.6],
      [-7, 0.2],
    ],
    [2.4, 1.6, 0.3],
  );
  h(
    [
      [-3, -4.4],
      [-3.4, -1],
      [-4, 1],
    ],
    [2, 1.4, 0.3],
  );
  drawFace(painter, bones, { eyes: '#b46cff', brow: '#77739c', expression });
  h(
    [
      [-4.2, -11],
      [-4.8, -7],
      [-3.4, -2.6],
    ],
    [2.8, 2.1, 0.4],
  );
  h(
    [
      [4, -12],
      [7.4, -9.4],
      [7.6, -5.4],
    ],
    [2.2, 1.7, 0.3],
  );
  h(
    [
      [1.4, -12],
      [4, -10.4],
      [4.8, -7.6],
    ],
    [2.2, 1.6, 0.3],
  );
  h(
    [
      [-1, -12],
      [-0.8, -9.4],
      [-2.2, -6.4],
    ],
    [2.4, 1.8, 0.4],
  );
  // The hat: wide brim, band with a crystal, and a tip that bends back
  painter.oval(at(0, -12.6), 13.4, 3.3, turn - 6, purpleCloth, { flat: 0.6 });
  painter.line(
    [at(-12.6, -11), at(-6, -9.7), at(2, -9.9), at(9, -11.2), at(12.8, -13.8)],
    GOLD_LINE,
  );
  painter.limb(at(-0.4, -14), at(-1.4, -18.6), 6.8, 4.6, purpleCloth);
  painter.strand(
    [at(-1.4, -16.6), at(-2.6, -20.6), cloth.tip[2], cloth.tip[4]],
    [4.6, 3.2, 1.9, 0.6],
    purpleCloth,
  );
  painter.line([at(-7, -14.4), at(-1, -13.8), at(6, -15.4)], GOLD_LINE, { width: 2 });
  painter.oval(at(3, -16), 2.4, 2.4, 0, gold);
  painter.oval(at(3, -16), 1.3, 1.3, 0, purpleCloth, { light: () => 0.6 });
  drawGem(painter, cloth.gem);
}

function drawGem(painter, [top, , , end]) {
  painter.line([top, end], GOLD_LINE);
  const [x, y] = end;
  painter.shape(
    [
      [x, y - 2],
      [x + 1.6, y + 0.6],
      [x, y + 3.4],
      [x - 1.6, y + 0.6],
    ],
    purpleCloth,
    { bevel: 1, light: () => 0.4 },
  );
}
