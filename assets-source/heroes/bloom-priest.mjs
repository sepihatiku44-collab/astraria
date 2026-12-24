// Bloom Priest: very long rose hair with flowers and a golden crown, a white dress, a lotus staff.
import { rgb } from '../render/paint.mjs';
import { createChain, add, local, mix, polar } from '../render/skeleton.mjs';
import { drawArm, drawFlower, drawLeg, drawPanel, ring } from './body.mjs';
import { drawFace } from './head.mjs';
import {
  gold,
  GOLD_LINE,
  greenCloth,
  pinkCloth,
  roseHair,
  skin,
  white,
  wood,
} from './materials.mjs';
import { HEAD_SIZE, WEAPON_SIZE } from './proportions.mjs';

const LEG = { upper: skin, lower: white, boot: white, top: 0.05, sizes: [3.6, 2.7, 2] };
const ARM = { upper: skin, lower: skin, hand: skin, sizes: [2.2, 1.9, 1.6, 1.8] };
const PINK_LINE = ['#f2aec2', '#d77f9f'].map(rgb);

/** What the player may change. The names are those of materials.mjs. */
export const changeable = { hair: 'roseHair', skin: 'skin', eyes: '#e0405a', outfit: 'pinkCloth' };

export function createCloth() {
  const silk = { count: 5, length: 19, stiff: 0.14, gravity: 0.9 };
  return {
    hair: createChain({ count: 8, length: 16, stiff: 0.12, gravity: 0.9, rest: 104 }),
    hairLow: createChain({ count: 7, length: 12, stiff: 0.12, gravity: 0.9, rest: 92 }),
    back: createChain({ ...silk, length: 22, rest: 112 }),
    middle: createChain({ ...silk, rest: 94 }),
    front: createChain({ ...silk, rest: 72 }),
    ribbon: createChain({ count: 5, length: 10, stiff: 0.08, gravity: 0.6, rest: 130 }),
    sleeve: createChain({ count: 3, length: 11, stiff: 0.12, rest: 90 }),
    sleeveFar: createChain({ count: 3, length: 11, stiff: 0.12, rest: 90 }),
  };
}

export function swing(cloth, bones, wind, repeats) {
  const { spine, pose, near, far } = bones;
  const at = local(bones.head, bones.headAngle);
  return {
    hair: cloth.hair(at(-5.6, -7), bones.headAngle, wind, repeats),
    hairLow: cloth.hairLow(at(-3, -4), bones.headAngle, wind, repeats),
    back: cloth.back(spine(-4, -5), pose.lean, wind, repeats),
    middle: cloth.middle(spine(0, -5), pose.lean, wind, repeats),
    front: cloth.front(spine(4, -5), pose.lean, wind, repeats),
    ribbon: cloth.ribbon(at(-7, -9), bones.headAngle, wind, repeats),
    sleeve: cloth.sleeve(mix(near.shoulder, near.elbow, 0.9), 0, wind, repeats),
    sleeveFar: cloth.sleeveFar(mix(far.shoulder, far.elbow, 0.9), 0, wind, repeats),
  };
}

export function draw(painter, bones, cloth, { expression = 'calm', hideWeapon = false } = {}) {
  const { spine, near, far, nearLeg, farLeg, pose } = bones;
  painter.zoom(HEAD_SIZE, bones.head, () => {
    painter.strand(cloth.hair, [4, 5, 5, 4.8, 4, 2.6, 0.6], roseHair, { light: () => -0.06 });
    painter.strand(cloth.hairLow, [3.6, 4.4, 4.2, 3.2, 1.6, 0.5], roseHair, {
      light: () => -0.12,
    });
  });
  drawSleeve(painter, far, cloth.sleeveFar, false);
  drawArm(painter, far, false, ARM);
  drawPanel(painter, cloth.back, cloth.front, pinkCloth, {
    flare: [-0.9, 0.7],
    light: -0.14,
    width: [8, 18],
  });
  drawLeg(painter, farLeg, false, LEG);
  drawLeg(painter, nearLeg, true, LEG);
  for (const leg of [farLeg, nearLeg]) {
    ring(painter, leg.knee, leg.ankle, 0.08, 2.9);
    painter.oval(mix(leg.knee, leg.ankle, 0.4), 1, 1.4, 0, gold, { shadow: false });
  }
  // Skirt in three layers over a pink one
  drawPanel(painter, cloth.back, cloth.middle, white, {
    flare: [-0.5, 0.3],
    trim: GOLD_LINE,
    width: [5, 10],
  });
  drawPanel(
    painter,
    cloth.middle.map(([x, y], i) => [x - i * 0.7, y - i * 0.5]),
    cloth.front.map(([x, y], i) => [x + i * 0.5, y - i * 0.3]),
    white,
    { trim: GOLD_LINE, folds: 0.6 },
  );
  painter.line(
    [mix(cloth.middle[3], cloth.front[3], 0.1), mix(cloth.middle[3], cloth.front[3], 0.95)],
    PINK_LINE,
  );

  painter.limb(spine(0.2, -5), spine(0.4, -12.4), 3.6, 4.7, white);
  painter.oval(spine(3, -10.4), 2.7, 2.7, 0, white, { shadow: false });
  painter.limb(spine(-3.6, -15), spine(3.8, -14.8), 1.9, 1.7, skin);
  painter.shape(
    [
      spine(-5, -13.6),
      spine(0, -12.4),
      spine(6, -13.4),
      spine(6, -10),
      spine(1, -8.8),
      spine(-5, -10.4),
    ],
    white,
    { bevel: 1.8 },
  );
  painter.line([spine(-4.8, -10.8), spine(1, -9.4), spine(5.8, -10.6)], GOLD_LINE);
  drawFlower(painter, spine(2.6, -12.4), 2.6, pinkCloth, gold, 0);
  painter.limb(spine(-3.8, -5.2), spine(4.2, -5), 1.6, 1.5, gold);
  drawFlower(painter, spine(-4.4, -5), 3, pinkCloth, pinkCloth, 30);

  // Behind the head, so it never hides the face
  if (!hideWeapon)
    painter.zoom(WEAPON_SIZE, near.hand, () => drawLotusStaff(painter, near.hand, pose.weapon));
  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, cloth, expression));
  drawArm(painter, near, true, ARM);
  drawSleeve(painter, near, cloth.sleeve, true);
}

function drawSleeve(painter, { shoulder, elbow, hand }, swinging, near) {
  const light = () => (near ? 0 : -0.16);
  const wrist = mix(elbow, hand, 0.55);
  painter.limb(shoulder, mix(shoulder, elbow, 0.5), 2.7, 2.6, white, { light });
  painter.shape(
    [
      mix(shoulder, elbow, 0.55),
      wrist,
      add(swinging.at(-1), [2, 0]),
      add(swinging.at(-1), [-3, -1]),
      add(elbow, [-2, 0]),
    ],
    white,
    { bevel: 2, light },
  );
  painter.line([wrist, add(swinging.at(-1), [2, 0]), add(swinging.at(-1), [-3, -1])], PINK_LINE);
  ring(painter, shoulder, elbow, 0.55, 2.6);
}

export function drawLotusStaff(painter, hand, angle) {
  const at = local(hand, angle);
  painter.limb(at(-18, 0), at(19, 0), 1, 1.2, wood);
  painter.strand(
    [at(-4, -1), at(0, 1.2), at(6, -1.2), at(12, 1.2), at(17, 0)],
    [0.5, 0.7, 0.7, 0.7, 0.5],
    gold,
  );
  painter.strand(
    [at(17, 1), at(22, 6), at(29, 5), at(32, -1), at(28.6, -5.4)],
    [1, 1.2, 1.2, 1.1, 0.5],
    gold,
  );
  painter.limb(at(19, -2), at(22, -5), 1.4, 0.5, greenCloth, { light: () => 0.2 });
  for (const turn of [-62, 62, -34, 34, 0]) {
    const root = at(19.6, 0);
    painter.limb(
      add(root, polar(angle + turn, 1)),
      add(root, polar(angle + turn, 6)),
      2,
      0.7,
      pinkCloth,
      { light: () => 0.08 },
    );
  }
  painter.oval(at(21, 0), 1.3, 1.3, 0, gold, { light: () => 0.3 });
}

function drawHead(painter, bones, cloth, expression) {
  const turn = bones.headAngle;
  const at = local(bones.head, turn);
  const h = (list, widths, options) =>
    painter.strand(
      list.map(([u, v]) => at(u, v)),
      widths,
      roseHair,
      options,
    );
  painter.strand(cloth.ribbon, [1, 1.4, 1.2, 0.5], pinkCloth);
  painter.oval(at(-1.4, -8.2), 7.2, 7, turn, roseHair, { light: () => -0.12 });
  drawFace(painter, bones, { eyes: '#e0405a', brow: '#a04a6c', expression });
  h(
    [
      [-3.8, -11.6],
      [-5, -6.6],
      [-4.2, -1.6],
      [-5, 2],
      [-4, 5.4],
    ],
    [2.8, 2.4, 2, 1.5, 0.3],
  );
  painter.oval(at(-0.2, -12.4), 6.7, 3.8, turn - 6, roseHair, { shadow: false });
  h(
    [
      [3.6, -13.2],
      [8, -10.4],
      [7.6, -4],
      [8.4, 1],
    ],
    [2.2, 1.7, 1.2, 0.3],
  );
  h(
    [
      [2, -13.4],
      [5.4, -11.4],
      [5.6, -8.4],
    ],
    [2.4, 1.7, 0.4],
  );
  h(
    [
      [-0.4, -13],
      [0.8, -10.6],
      [-0.8, -7.4],
    ],
    [2.4, 1.8, 0.4],
  );
  // Crown and flowers
  painter.strand([at(-5.6, -14.4), at(0.4, -16.4), at(6.4, -14)], [0.8, 1.2, 0.7], gold);
  painter.shape([at(0, -16.4), at(1.6, -21), at(3.2, -16)], gold, { bevel: 1 });
  painter.shape([at(3.6, -16), at(5.6, -18.8), at(6, -14.8)], gold, { bevel: 1 });
  painter.oval(at(1.6, -17), 0.9, 0.9, 0, pinkCloth, { shadow: false });
  painter.limb(at(-7, -9), at(-10, -7), 1.6, 0.5, greenCloth, { light: () => 0.2 });
  painter.limb(at(-6, -15), at(-9, -17), 1.6, 0.5, greenCloth, { light: () => 0.2 });
  drawFlower(painter, at(-6.4, -12), 4.4, pinkCloth, gold, 14);
}
