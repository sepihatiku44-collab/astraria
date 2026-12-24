// Blade Dancer: a long lilac ponytail with golden flowers, black and white silk, two curved blades.
import { rgb } from '../render/paint.mjs';
import { createChain, add, local, mix, polar } from '../render/skeleton.mjs';
import { drawArm, drawFlower, drawLeg, drawPanel, ring } from './body.mjs';
import { drawFace } from './head.mjs';
import {
  blackLeather,
  darkCloth,
  darkLeather,
  gold,
  GOLD_LINE,
  lilacHair,
  pinkCloth,
  purpleCloth,
  skin,
  white,
} from './materials.mjs';
import { HEAD_SIZE, WEAPON_SIZE } from './proportions.mjs';

const LEG = {
  upper: skin,
  lower: blackLeather,
  boot: blackLeather,
  top: 0.1,
  sizes: [3.7, 2.7, 1.9],
};
const ARM = { upper: skin, lower: darkCloth, hand: skin, sizes: [2.2, 1.9, 1.6, 1.8] };

/** What the player may change. The names are those of materials.mjs. */
export const changeable = {
  hair: 'lilacHair',
  skin: 'skin',
  eyes: '#a35cf0',
  outfit: 'purpleCloth',
};

export function createCloth() {
  const silk = { count: 6, length: 23, stiff: 0.09, gravity: 0.85 };
  return {
    hair: createChain({ count: 9, length: 19, stiff: 0.09, gravity: 0.8, rest: 128 }),
    hairLow: createChain({ count: 8, length: 15, stiff: 0.09, gravity: 0.9, rest: 112 }),
    back: createChain({ ...silk, rest: 118 }),
    middle: createChain({ ...silk, rest: 98 }),
    front: createChain({ ...silk, length: 19, rest: 72 }),
    ribbon: createChain({ count: 6, length: 20, stiff: 0.05, gravity: 0.6, rest: 135 }),
    sleeve: createChain({ count: 3, length: 9, stiff: 0.1, rest: 90 }),
    sleeveFar: createChain({ count: 3, length: 9, stiff: 0.1, rest: 90 }),
  };
}

export function swing(cloth, bones, wind, repeats) {
  const { spine, pose, near, far } = bones;
  const at = local(bones.head, bones.headAngle);
  return {
    hair: cloth.hair(at(-5.4, -14), bones.headAngle, wind, repeats),
    hairLow: cloth.hairLow(at(-6, -12.6), bones.headAngle, wind, repeats),
    back: cloth.back(spine(-4.4, -3), pose.lean, wind, repeats),
    middle: cloth.middle(spine(-1, -2), pose.lean, wind, repeats),
    front: cloth.front(spine(4, -3), pose.lean, wind, repeats),
    ribbon: cloth.ribbon(spine(-5, -4), pose.lean, wind, repeats),
    sleeve: cloth.sleeve(mix(near.elbow, near.hand, 0.3), 0, wind, repeats),
    sleeveFar: cloth.sleeveFar(mix(far.elbow, far.hand, 0.3), 0, wind, repeats),
  };
}

export function draw(painter, bones, cloth, { expression = 'fierce', hideWeapon = false } = {}) {
  const { spine, near, far, nearLeg, farLeg, pose } = bones;
  painter.zoom(HEAD_SIZE, bones.head, () => drawPonytail(painter, cloth));
  drawPanel(painter, cloth.back, cloth.middle, white, {
    flare: [-0.5, 0.2],
    trim: GOLD_LINE,
    light: -0.14,
    width: [4, 9],
  });
  drawSleeve(painter, far, cloth.sleeveFar, false);
  if (!hideWeapon)
    painter.zoom(WEAPON_SIZE, far.hand, () => drawBlade(painter, far.hand, pose.other, -1));
  drawArm(painter, far, false, ARM);
  drawLeg(painter, farLeg, false, LEG);
  drawLeg(painter, nearLeg, true, LEG);
  for (const leg of [farLeg, nearLeg]) {
    ring(painter, leg.knee, leg.ankle, 0.1, 2.8);
    ring(painter, leg.knee, leg.ankle, 0.8, 2.2);
  }
  ring(painter, nearLeg.root, nearLeg.knee, 0.6, 3.2, ['#6d6a90', '#2c3050'].map(rgb));

  // Slim body: black top, open shoulders
  painter.shape(
    [spine(-3.4, -6), spine(3.6, -6), spine(5.6, 2.6), spine(1, 4), spine(-5, 2.6)],
    darkCloth,
    { bevel: 3 },
  );
  painter.limb(spine(0.2, -4), spine(0.4, -13), 3.7, 4.9, darkCloth);
  painter.oval(spine(3.2, -10.6), 2.7, 2.6, 0, darkCloth, { shadow: false });
  painter.limb(spine(-3.6, -15.2), spine(3.8, -15), 1.9, 1.7, skin);
  painter.line([spine(-3.4, -12.6), spine(1, -14), spine(5.4, -11.6)], GOLD_LINE);
  painter.line([spine(2.4, -13.4), spine(2.2, -8)], GOLD_LINE);
  // Silk panels in front and at the side, tied with a purple sash
  drawPanel(
    painter,
    cloth.back,
    cloth.middle.map(([x, y], i) => [x - 2.4, y - i * 0.9]),
    purpleCloth,
    { flare: [0.1, 0], trim: GOLD_LINE },
  );
  drawPanel(
    painter,
    cloth.front.map(([x, y], i) => [x - 1.4, y - i * 0.4]),
    cloth.front.map(([x, y], i) => [x + 2 + i * 0.3, y]),
    white,
    { trim: GOLD_LINE },
  );
  painter.strand(cloth.ribbon, [1.4, 1.7, 1.6, 1.2, 0.5], purpleCloth, { light: () => 0.12 });
  painter.limb(spine(-4.4, -4.2), spine(4.6, -4), 2.2, 2, purpleCloth);
  painter.line([spine(-4, -4.4), spine(4.4, -4.2)], [rgb('#b592f4')]);
  drawFlower(painter, spine(-3.4, -4.6), 2.8, purpleCloth, gold, 20);

  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, cloth, expression));
  drawSleeve(painter, near, cloth.sleeve, true);
  if (!hideWeapon)
    painter.zoom(WEAPON_SIZE, near.hand, () => drawBlade(painter, near.hand, pose.weapon, 1));
  drawArm(painter, near, true, ARM);
  ring(painter, near.shoulder, near.elbow, 0.55, 2.3);
  ring(painter, near.elbow, near.hand, 0.8, 1.9);
}

/** Wide white sleeves that start below the elbow. */
function drawSleeve(painter, { elbow, hand }, swinging, near) {
  const wrist = mix(elbow, hand, 0.7);
  painter.shape(
    [elbow, wrist, swinging.at(-1), add(swinging[2], [-2, 0]), add(elbow, [-1, 1.4])],
    white,
    {
      bevel: 1.8,
      light: () => (near ? 0 : -0.16),
    },
  );
  painter.line([wrist, swinging.at(-1)], ['#8458d8', '#d3a9ff'].map(rgb));
}

/** edge: which side is sharp. */
export function drawBlade(painter, hand, angle, edge) {
  const at = local(hand, angle);
  const points = [];
  for (let i = 0; i <= 6; i++) points.push(at(4 + i * 4, -edge * (i * i * 0.13)));
  const part = painter.strand(points, [1.7, 1.8, 1.7, 1.5, 1.1, 0.3], purpleCloth, {
    light: (t, nx, ny) =>
      0.28 -
      (nx * Math.sin((angle * Math.PI) / 180) - ny * Math.cos((angle * Math.PI) / 180)) *
        0.1 *
        edge,
  });
  painter.line(
    points.map(([x, y]) => add([x, y], polar(angle + 90 * edge, 0.9))),
    ['#ffffff', '#ead9ff', '#ffffff'].map(rgb),
    { over: [part] },
  );
  painter.limb(at(-5, 0), at(2.6, 0), 1.1, 1.1, darkLeather);
  drawFlower(painter, at(3.4, 0), 2.2, gold, pinkCloth, angle);
  painter.strand(
    [at(-5, 0), add(at(-6.4, 0), [0, 2]), add(at(-7, 0), [-0.6, 6])],
    [0.6, 0.9, 0.5],
    purpleCloth,
    { light: () => 0.2 },
  );
}

function drawPonytail(painter, { hair, hairLow }) {
  painter.strand(hairLow, [2.6, 4, 4.2, 3.4, 2, 0.5], lilacHair, {
    light: (t) => -0.12 - t * 0.06,
  });
  painter.strand(hair, [2.6, 4.4, 5, 4.4, 2.8, 0.5], lilacHair);
  const inner = (shift) => hair.map(([x, y], i) => [x + shift * Math.min(1, i / 3), y + 0.4]);
  painter.strand(inner(-2), [0.4, 0.9, 1, 0.8, 0.3], lilacHair, {
    shadow: false,
    light: () => 0.16,
  });
  painter.strand(inner(1.8), [0.4, 0.8, 1, 0.8, 0.3], lilacHair, {
    shadow: false,
    light: () => -0.2,
  });
}

function drawHead(painter, bones, cloth, expression) {
  const turn = bones.headAngle;
  const at = local(bones.head, turn);
  const h = (list, widths, options) =>
    painter.strand(
      list.map(([u, v]) => at(u, v)),
      widths,
      lilacHair,
      options,
    );
  painter.oval(at(-1, -8.4), 6.7, 6.7, turn, lilacHair, { light: () => -0.12 });
  drawFace(painter, bones, { eyes: '#a35cf0', brow: '#6a5a94', expression });
  h(
    [
      [-3.6, -11.6],
      [-4.6, -7],
      [-3.4, -1.6],
      [-4.2, 2.4],
    ],
    [2.6, 2, 1.4, 0.3],
  );
  painter.oval(at(-0.4, -12.4), 6.3, 3.7, turn - 12, lilacHair, { shadow: false });
  h(
    [
      [3.4, -13.4],
      [7.6, -11],
      [7.4, -5],
      [6, -2.6],
    ],
    [2.2, 1.6, 1, 0.3],
  );
  h(
    [
      [1.8, -13.6],
      [5.2, -11.8],
      [5.6, -8.6],
    ],
    [2.4, 1.7, 0.4],
  );
  h(
    [
      [-0.6, -13],
      [0.4, -10.4],
      [-1, -7.2],
    ],
    [2.4, 1.7, 0.4],
  );
  // Golden leaves and flowers hold the ponytail
  painter.strand(
    [at(-7, -11), at(-4, -15.6), at(1.4, -16.8), at(5, -15)],
    [0.7, 1.4, 1.3, 0.5],
    gold,
  );
  drawFlower(painter, at(-5, -14), 3.6, pinkCloth, gold, 10);
  painter.oval(at(0.6, -17), 1.3, 1.1, 0, gold);
  painter.strand(
    [at(-6.6, -11.6), at(-7.6, -8), add(cloth.hair[2], [2, 3])],
    [0.7, 1.1, 0.5],
    purpleCloth,
    { light: () => 0.12 },
  );
}
