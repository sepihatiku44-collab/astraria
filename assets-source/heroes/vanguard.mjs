// Vanguard: brown hair with a white streak, silver armour with gold, blue cape, sword and shield.
import { rgb } from '../render/paint.mjs';
import { createChain, local, mix, polar, add } from '../render/skeleton.mjs';
import { angleOf, spread } from './body.mjs';
import { drawFace } from './head.mjs';
import {
  blueCloth,
  brownHair,
  darkCloth,
  darkLeather,
  gold,
  GOLD_LINE,
  leather,
  silverHair,
  steel,
} from './materials.mjs';
import { HEAD_SIZE, WEAPON_SIZE } from './proportions.mjs';

/** What the player may change. The names are those of materials.mjs. */
export const changeable = { hair: 'brownHair', skin: 'skin', eyes: '#4fb4ff', outfit: 'blueCloth' };

export function createCloth() {
  const cape = { count: 7, length: 31, stiff: 0.1, gravity: 0.9 };
  return {
    capeBack: createChain({ ...cape, rest: 103 }),
    capeFront: createChain({ ...cape, rest: 90 }),
    tabard: createChain({ count: 4, length: 13, stiff: 0.3, rest: 90 }),
    hair: createChain({ count: 3, length: 6, stiff: 0.6, gravity: 0.3, rest: 150 }),
  };
}

/** Moves the cloth one frame on. */
export function swing(cloth, bones, wind, repeats) {
  const { spine, pose } = bones;
  return {
    capeBack: cloth.capeBack(spine(-5.5, -15), pose.lean, wind, repeats),
    capeFront: cloth.capeFront(spine(1, -15), pose.lean, wind, repeats),
    tabard: cloth.tabard(spine(2.5, -1), pose.lean, wind, repeats),
    hair: cloth.hair(
      add(bones.head, polar(bones.headAngle - 150, 9)),
      bones.headAngle,
      wind,
      repeats,
    ),
  };
}

export function draw(painter, bones, cloth, { expression, hideWeapon = false } = {}) {
  const { spine, near, far, nearLeg, farLeg, pose } = bones;
  drawCape(painter, cloth);
  drawArm(painter, far, false);
  drawLeg(painter, farLeg, -0.12);
  drawLeg(painter, nearLeg, 0);

  // Chain shirt and skirt plates under the breastplate
  painter.shape(
    [spine(-6, -4), spine(6, -4), spine(8.4, 6), spine(3, 8), spine(-3, 7), spine(-7.6, 5)],
    darkCloth,
    { bevel: 3, folds: (x) => Math.sin(x * 1.5) * 0.35 },
  );
  painter.shape(
    [spine(-7, -2), spine(-2, -2), spine(-2.4, 6), spine(-6, 7.6), spine(-8.8, 5)],
    steel,
    { bevel: 2.2 },
  );
  painter.line([spine(-8.6, 5), spine(-6, 7), spine(-2.6, 5.6)], GOLD_LINE);
  painter.shape([spine(5, -2), spine(7.2, -2), spine(9, 4), spine(6, 6)], steel, { bevel: 2 });
  const [a, b, c, d, e] = cloth.tabard;
  const wide = (p, w) => [p[0] + w, p[1]];
  const cloak = painter.shape(
    [wide(a, -3.4), wide(a, 3.4), wide(c, 3.8), wide(d, 3.8), e, wide(d, -3.8), wide(c, -3.6)],
    blueCloth,
    { bevel: 2 },
  );
  painter.line([wide(b, -3), wide(d, -3), e, wide(d, 3), wide(b, 3)], GOLD_LINE, { over: [cloak] });

  painter.limb(spine(0.4, -3), spine(0.4, -12), 5.6, 6.6, darkCloth);
  const chest = painter.shape(
    [
      spine(-6.6, -15.4),
      spine(3, -16.4),
      spine(7.6, -13),
      spine(7.6, -8),
      spine(4.4, -3.6),
      spine(-4, -3.6),
      spine(-6.8, -8),
    ],
    steel,
    { bevel: 5, tilt: [-0.1, -0.1] },
  );
  painter.line([spine(3.4, -15), spine(3, -9), spine(2.6, -4)], [rgb('#5f6b88')], {
    over: [chest],
  });
  painter.line([spine(-6, -9.4), spine(-1, -8), spine(3, -10.6), spine(7.4, -9.4)], GOLD_LINE, {
    over: [chest],
  });
  painter.limb(spine(-5.4, -2.4), spine(6, -2.4), 1.7, 1.7, leather);
  painter.shape([spine(1, -4.2), spine(4.4, -4.2), spine(4.4, -0.8), spine(1, -0.8)], gold, {
    bevel: 1,
  });

  // Scarf
  painter.limb(spine(-4.4, -16), spine(5.4, -15), 2.6, 2.2, blueCloth);

  if (!pose.shieldBehind) drawShield(painter, far, pose);
  const sword = () =>
    hideWeapon || painter.zoom(WEAPON_SIZE, near.hand, () => drawSword(painter, near, pose.weapon));
  // A blade that points up goes behind the head, so it does not hide the face
  const raised = polar(pose.weapon, 1)[1] < -0.35;
  if (raised) sword();
  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, cloth, expression));
  if (!raised) sword();
  drawArm(painter, near, true);
}

function drawCape(painter, { capeBack, capeFront }) {
  const [back, front] = spread(
    capeBack.map(([x, y], i) => [x - i * 1.15, y]),
    capeFront.map(([x, y], i) => [x + i * 0.25, y]),
    6,
    15,
  );
  const cape = painter.shape([...back, ...front.toReversed()], blueCloth, {
    bevel: 2.5,
    folds: (x, y) => Math.sin(x * 0.85 + y * 0.16) * 0.55,
    light: () => -0.08,
  });
  const end = [back.at(-1), front.at(-1)];
  const up = [back.at(-2), front.at(-2)];
  const inner = end.map((p, i) => mix(p, up[i], 0.28));
  painter.line([mix(...inner, 0.02), mix(...inner, 0.98)], GOLD_LINE, { over: [cape], width: 1.5 });
  painter.line(
    back.map(([x, y]) => [x + 1.1, y]),
    GOLD_LINE,
    { over: [cape] },
  );
}

function drawLeg(painter, { root, knee, ankle, angle }, dark) {
  const light = () => dark;
  painter.limb(root, knee, 4.4, 3.4, darkCloth, { light });
  painter.limb(mix(root, knee, 0.25), mix(root, knee, 0.75), 4.1, 3.6, steel, {
    light: () => dark - 0.06,
  });
  painter.limb(knee, ankle, 3.3, 2.5, steel, { bulge: 0.7, light });
  painter.oval(add(knee, [0.8, 0]), 3, 3.1, 0, steel, { light });
  const plate = painter.oval(add(knee, [1.2, 0]), 1.8, 1.9, 0, gold, { light });
  const foot = local(ankle, angle);
  painter.shape(
    [foot(-2.8, -2), foot(2.4, -2), foot(5, 0.6), foot(7, 1.8), foot(7, 3.2), foot(-3.2, 3.2)],
    steel,
    { bevel: 2, light },
  );
  painter.line([foot(-3, -2), foot(2.8, -2)], GOLD_LINE);
  return plate;
}

function drawArm(painter, { shoulder, elbow, hand }, near) {
  const light = () => (near ? 0 : -0.12);
  painter.limb(shoulder, elbow, 3.1, 2.7, darkCloth, { light });
  painter.limb(elbow, mix(elbow, hand, 0.82), 2.8, 2.5, steel, { bulge: 0.5, light });
  painter.oval(elbow, 2.7, 2.7, 0, steel, { light });
  painter.line(
    [mix(elbow, hand, 0.62), add(mix(elbow, hand, 0.62), polar(angleOf(elbow, hand) + 90, 2.6))],
    GOLD_LINE,
  );
  painter.line(
    [mix(elbow, hand, 0.62), add(mix(elbow, hand, 0.62), polar(angleOf(elbow, hand) - 90, 2.6))],
    GOLD_LINE,
  );
  painter.oval(hand, 2.5, 2.4, 0, darkLeather, { light });
  // Shoulder plate in two layers, with a golden rim
  const angle = (Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]) * 180) / Math.PI - 90;
  const at = local(shoulder, angle * 0.55);
  painter.oval(at(-0.4, 2.6), 4.4, 3.4, angle * 0.55, steel, { light });
  painter.oval(at(-0.2, 0.2), 5.2, 4.3, angle * 0.55 - 8, gold, { light });
  painter.oval(at(-0.1, -0.7), 4.9, 3.9, angle * 0.55 - 8, steel, { light, shadow: false });
}

function drawShield(painter, { hand, elbow }, { other }) {
  const at = local(add(hand, [1.5, 0.5]), other);
  const edge = [
    [0, -14.5],
    [3.4, -11.6],
    [7.6, -11.6],
    [7, 2],
    [4, 9],
    [0, 14.5],
    [-4, 9],
    [-7, 2],
    [-7.6, -11.6],
    [-3.4, -11.6],
  ];
  const scaled = (k) => edge.map(([u, v]) => at(u * k * 0.86, v * k));
  painter.shape(scaled(1), steel, { bevel: 2 });
  const inner = painter.shape(scaled(0.8), blueCloth, { bevel: 4, shadow: false });
  const bright = [...GOLD_LINE];
  painter.line([at(0, -10), at(0, 10)], bright, { over: [inner], width: 1.8 });
  painter.line([at(-4.6, -3), at(-1.4, -1), at(0, -5), at(1.4, -1), at(4.6, -3)], bright, {
    over: [inner],
  });
  painter.line([at(-3, 3.4), at(0, 0.6), at(3, 3.4)], bright, { over: [inner] });
  painter.line(scaled(0.84).concat([scaled(0.84)[0]]), GOLD_LINE);
  return elbow;
}

export function drawSword(painter, { hand }, angle) {
  const at = local(hand, angle);
  const steelTip = 34;
  const blade = [at(5, -2.3), at(27, -1.9), at(steelTip, 0), at(27, 1.9), at(5, 2.3)];
  // The upper half of the blade catches the light, the lower half does not
  const [nx, ny] = polar(angle - 90, 1);
  const lit = nx * -0.46 + ny * -0.66 > 0 ? 1 : -1;
  const part = painter.part(
    [
      Math.min(...blade.map((p) => p[0])),
      Math.min(...blade.map((p) => p[1])),
      Math.max(...blade.map((p) => p[0])),
      Math.max(...blade.map((p) => p[1])),
    ],
    steel,
    (x, y) => {
      const [dx, dy] = [x - hand[0], y - hand[1]];
      const along = dx * -ny + dy * nx;
      const side = dx * nx + dy * ny;
      if (along < 4 || along > steelTip) return null;
      const half = along > 27 ? (1.95 * (steelTip - along)) / 7 : 2.2;
      if (Math.abs(side) > half + 0.25) return null;
      return [0, 0, 1, side * lit > 0.2 ? 0.45 : -0.22];
    },
  );
  painter.line([at(7, 0), at(25, 0)], ['#d8f4ff', '#58b4ff', '#2f7ff0', '#2f6fe0'].map(rgb), {
    over: [part],
  });
  painter.limb(at(-5, 0), at(3, 0), 1.2, 1.2, darkLeather);
  painter.oval(at(-5.6, 0), 1.7, 1.7, 0, gold);
  painter.strand(
    [at(6.4, -5.4), at(4, -2.6), at(3.4, 0), at(4, 2.6), at(6.4, 5.4)],
    [0.9, 1.5, 1.8, 1.5, 0.9],
    gold,
  );
  painter.oval(at(4, 0), 1.3, 1.3, 0, blueCloth, { light: () => 0.4 });
}

function drawHead(painter, bones, cloth, expression = 'fierce') {
  const at = local(bones.head, bones.headAngle);
  const h = (list, widths, options) =>
    painter.strand(
      list.map(([u, v]) => at(u, v)),
      widths,
      brownHair,
      options,
    );
  // Hair behind the head
  painter.oval(at(-1.6, -8.6), 7.2, 6.9, bones.headAngle, brownHair, { light: () => -0.12 });
  const tail = cloth.hair;
  painter.strand([at(-5, -9), tail[1], tail[3]], [2.4, 1.7, 0.4], brownHair, {
    light: () => -0.06,
  });
  h(
    [
      [-5, -6.4],
      [-7.6, -4.6],
      [-9.6, -4.4],
    ],
    [2.4, 1.5, 0.3],
  );
  h(
    [
      [-4.4, -5],
      [-5.8, -2.6],
      [-7.4, -1.8],
    ],
    [2, 1.3, 0.3],
  );
  drawFace(painter, bones, { eyes: '#4fb4ff', brow: '#33201f', expression });
  // Ear side, then the fringe in single locks from back to front
  h(
    [
      [-4.4, -11],
      [-4.8, -7.4],
      [-3.6, -4],
    ],
    [2.8, 2, 0.4],
  );
  h(
    [
      [-3, -12.6],
      [-7.6, -13.6],
      [-11, -11.6],
    ],
    [3, 2.2, 0.3],
  );
  h(
    [
      [-3.4, -13],
      [-6.6, -16.4],
      [-9.6, -17],
    ],
    [2.8, 2, 0.3],
  );
  h(
    [
      [-1, -13.6],
      [-2, -17.2],
      [-4.6, -19.6],
    ],
    [2.8, 1.9, 0.3],
  );
  h(
    [
      [1, -13.6],
      [2.4, -17],
      [1.6, -19.4],
    ],
    [2.6, 1.7, 0.3],
  );
  h(
    [
      [2.4, -13],
      [6.4, -15.4],
      [8, -17.2],
    ],
    [2.6, 1.6, 0.3],
  );
  painter.oval(at(0, -12.2), 6.6, 3.7, bones.headAngle - 4, brownHair, { shadow: false });
  h(
    [
      [3, -13.4],
      [8, -12.4],
      [9.4, -8],
    ],
    [2.6, 1.9, 0.3],
  );
  h(
    [
      [1, -13],
      [4.4, -11.6],
      [5.6, -8.2],
    ],
    [2.5, 1.7, 0.4],
  );
  h(
    [
      [-1.6, -12.8],
      [-1.4, -9.6],
      [-2.8, -6.8],
    ],
    [2.5, 1.8, 0.4],
  );
  painter.strand(
    [at(-1, -15), at(2.6, -14), at(3, -10.4), at(1.4, -7.4)],
    [0.8, 1.7, 1.6, 0.4],
    silverHair,
  );
}
