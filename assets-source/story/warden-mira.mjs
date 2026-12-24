// Warden Mira: chestnut braid over the shoulder, a long green warden's cloak with golden seams, a
// corset, a skirt, tall boots, and a staff with a warm lantern.
import { material, rgb } from '../render/paint.mjs';
import { createChain, add, local, mix } from '../render/skeleton.mjs';
import { drawArm, drawLeg, drawPanel, ring } from '../heroes/body.mjs';
import { drawFace } from '../heroes/head.mjs';
import {
  darkLeather,
  gold,
  GOLD_DARK,
  GOLD_LINE,
  leather,
  white,
  wood,
} from '../heroes/materials.mjs';
import { HEAD_SIZE } from '../heroes/proportions.mjs';

const hair = material('2c100e 55201a 8a3a26 b85c36 de8c54 f8c48c', { shine: 0.4, ambient: 0.32 });
const cloak = material('0c2220 14403a 1f6250 338a68 62b488 a4dcb0', { ambient: 0.24 });
const skirt = material('1c1430 32244e 4c3a74 6c569a 947cbe c4aee0', { ambient: 0.28 });
const glass = material('b85c14 f09428 ffc64c ffe88c fffbd8', { ambient: 0.6 });

const LEG = { upper: darkLeather, lower: darkLeather, boot: leather, top: 0.05 };
const ARM = { upper: white, lower: white, hand: leather, sizes: [2.6, 2.4, 1.9, 1.9] };

/** Stands at ease and leans on the staff. */
export const clip = {
  frames: 12,
  loop: true,
  expression: 'calm',
  keys: [
    [
      0,
      {
        hip: [0, -30.5],
        lean: 1,
        near: [98, 0.86, 1],
        far: [22, 1, 1],
        nearFoot: [-4, -3, 0],
        farFoot: [5, -3, 0],
        weapon: -90,
      },
    ],
    [0.5, { hip: [0, -29.6], lean: 2, wind: [-0.4, 0], near: [96, 0.84, 1], far: [21, 0.98, 1] }],
    [
      1,
      {
        hip: [0, -30.5],
        lean: 1,
        near: [98, 0.86, 1],
        far: [22, 1, 1],
        wind: [0, 0],
      },
    ],
  ],
};

export function createCloth() {
  const long = { count: 6, length: 33, stiff: 0.16, gravity: 1 };
  const silk = { count: 5, length: 22, stiff: 0.2, gravity: 1 };
  return {
    back: createChain({ ...long, rest: 101 }),
    front: createChain({ ...long, rest: 90 }),
    skirtBack: createChain({ ...silk, rest: 98 }),
    skirtFront: createChain({ ...silk, rest: 80 }),
  };
}

export function swing(cloth, bones, wind, repeats) {
  const { spine, pose } = bones;
  return {
    back: cloth.back(spine(-6, -14), pose.lean, wind, repeats),
    front: cloth.front(spine(-1, -14), pose.lean, wind, repeats),
    skirtBack: cloth.skirtBack(spine(-4, -4), pose.lean, wind, repeats),
    skirtFront: cloth.skirtFront(spine(4, -4), pose.lean, wind, repeats),
  };
}

export function draw(painter, bones, cloth, { expression = 'calm' } = {}) {
  const { spine, near, far, nearLeg, farLeg } = bones;
  drawPanel(painter, cloth.back, cloth.front, cloak, {
    flare: [-0.8, 0.4],
    trim: GOLD_LINE,
    light: -0.06,
    width: [7, 16],
  });
  drawLantern(painter, far.hand);
  drawArm(painter, far, false, ARM);
  drawLeg(painter, farLeg, false, LEG);
  drawLeg(painter, nearLeg, true, LEG);
  for (const leg of [farLeg, nearLeg]) ring(painter, leg.knee, leg.ankle, 0.12, 3.1, GOLD_DARK);
  drawPanel(painter, cloth.skirtBack, cloth.skirtFront, skirt, {
    flare: [-0.4, 0.5],
    trim: GOLD_LINE,
    folds: 0.7,
    width: [8, 14],
  });
  // Blouse, corset with laces, belt with a pouch
  painter.shape(
    [spine(-5.2, -15), spine(5.4, -15), spine(6, -9), spine(4.6, -4), spine(-4.8, -4)],
    white,
    { bevel: 3 },
  );
  painter.oval(spine(3, -10.6), 2.6, 2.4, 0, white, { shadow: false });
  const corset = painter.shape(
    [spine(-5.2, -10), spine(1, -8.4), spine(5.8, -8.8), spine(4.8, -3), spine(-4.8, -3)],
    leather,
    { bevel: 2.4 },
  );
  for (const v of [-7.4, -5.6]) {
    painter.line([spine(1.6, v), spine(4, v + 0.8)], [rgb('#f4e4c0')], { over: [corset] });
  }
  painter.limb(spine(-4.8, -3), spine(5, -3), 1.4, 1.4, darkLeather);
  painter.oval(spine(3, -3), 1.7, 1.6, 0, gold);
  painter.shape([spine(-6.4, -2.4), spine(-2.4, -2.4), spine(-2.6, 2), spine(-6, 2)], leather, {
    bevel: 1.6,
  });
  // The hood lies around her shoulders, held by a golden leaf
  painter.oval(spine(-3.4, -16), 5, 3.1, 16, cloak, { light: () => -0.05 });
  painter.limb(spine(-4.8, -15.2), spine(5, -14.6), 2.9, 2.4, cloak);
  painter.shape([spine(2.4, -15.8), spine(5.6, -14), spine(3.6, -11.4), spine(1.6, -13.6)], gold, {
    bevel: 1.2,
  });
  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, expression));
  drawArm(painter, near, true, ARM);
  painter.oval(add(near.shoulder, [0, -0.6]), 3.8, 3.4, 0, cloak);
  ring(painter, near.elbow, near.hand, 0.5, 2.5, GOLD_DARK);
}

/** A staff that stands on the ground, with a lantern on its hook. */
function drawLantern(painter, hand) {
  const [x, y] = hand;
  painter.limb([x, 0], [x + 0.4, y - 34], 1.1, 1.3, wood);
  for (const at of [0.2, 0.72]) painter.oval(mix([x, 0], [x, y - 34], at), 1.9, 1.2, 0, gold);
  painter.strand(
    [
      [x, y - 33],
      [x + 2, y - 39],
      [x + 13, y - 39],
      [x + 14, y - 34],
    ],
    [1.2, 1.2, 1, 0.7],
    gold,
  );
  const [cx, cy] = [x + 14, y - 26.5];
  painter.limb([cx, cy - 7], [cx, cy - 5], 0.7, 0.7, gold);
  painter.shape(
    [
      [cx - 1, cy - 6.5],
      [cx + 1, cy - 6.5],
      [cx + 4.4, cy - 3.6],
      [cx - 4.4, cy - 3.6],
    ],
    gold,
    { bevel: 1.4 },
  );
  painter.oval([cx, cy], 3.6, 4.2, 0, glass, { light: () => 0.24 });
  painter.oval([cx, cy + 0.4], 1.6, 2.4, 0, glass, { shadow: false, light: () => 0.8 });
  painter.line(
    [
      [cx, cy - 4],
      [cx, cy + 4],
    ],
    GOLD_DARK,
  );
  painter.limb([cx - 3, cy + 4.6], [cx + 3, cy + 4.6], 1.2, 1.2, gold);
}

function drawHead(painter, bones, expression) {
  const turn = bones.headAngle;
  const at = local(bones.head, turn);
  const h = (list, widths, options) =>
    painter.strand(
      list.map(([u, v]) => at(u, v)),
      widths,
      hair,
      options,
    );
  painter.oval(at(-1.4, -8.4), 7.2, 7, turn, hair, { light: () => -0.12 });
  drawFace(painter, bones, { eyes: '#58c878', brow: '#6e2f22', expression });
  // A braid that falls over the shoulder in front
  const braid = [at(-5, -3), at(-6.2, 0.4), at(-5.2, 4), at(-4, 7.6), at(-4.2, 10.4)];
  painter.strand(braid, [2.6, 2.7, 2.5, 2.1, 1], hair);
  for (const [i, t] of [0.35, 0.7, 1, 1.4, 1.8, 2.2, 2.6].entries()) {
    const n = Math.min(2, Math.floor(t));
    painter.oval(mix(braid[n], braid[n + 1], t - n), 2.7 - i * 0.12, 1.6, 26 + i * 4, hair);
  }
  ring(painter, braid[3], braid[4], 0.1, 2, GOLD_LINE);
  h(
    [
      [-4.6, -11.6],
      [-6.2, -7],
      [-4.8, -2.4],
    ],
    [2.8, 2.3, 0.6],
  );
  painter.oval(at(0, -12.6), 6.7, 3.9, turn - 6, hair, { shadow: false });
  h(
    [
      [3.4, -13.4],
      [8, -11.4],
      [7.8, -5.6],
      [6.8, -1.4],
    ],
    [2.3, 1.8, 1.2, 0.3],
  );
  h(
    [
      [1.6, -13.6],
      [5.4, -11.8],
      [5.8, -8.6],
    ],
    [2.5, 1.7, 0.4],
  );
  h(
    [
      [-0.8, -13],
      [0.4, -10.8],
      [-1.4, -7.4],
    ],
    [2.5, 1.8, 0.4],
  );
  // Two golden leaves behind the ear
  painter.oval(at(-5.6, -10.6), 2.4, 1, -50, gold, { shadow: false });
  painter.oval(at(-4, -12.4), 2.2, 0.9, -74, gold, { shadow: false });
}
