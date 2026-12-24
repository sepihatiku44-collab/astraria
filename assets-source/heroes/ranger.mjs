// Ranger: silver hair with a green headband, a hooded green cape, leather straps, a bow and a quiver.
import { rgb } from '../render/paint.mjs';
import { createChain, add, local, mix } from '../render/skeleton.mjs';
import { drawArm, drawLeg, drawPanel, ring } from './body.mjs';
import { drawFace } from './head.mjs';
import {
  darkCloth,
  gold,
  GOLD_DARK,
  GOLD_LINE,
  greenCloth,
  leather,
  silverHair,
  white,
  wood,
} from './materials.mjs';
import { HEAD_SIZE } from './proportions.mjs';

const LEG = { upper: darkCloth, lower: darkCloth, boot: leather, top: 0.25 };
const ARM = { upper: white, lower: leather, hand: leather, sizes: [2.8, 2.4, 2.1, 1.9] };

/** What the player may change. The names are those of materials.mjs. */
export const changeable = {
  hair: 'silverHair',
  skin: 'skin',
  eyes: '#6fe06a',
  outfit: 'greenCloth',
};

export function createCloth() {
  const cape = { count: 6, length: 24, stiff: 0.1 };
  return {
    back: createChain({ ...cape, rest: 108 }),
    front: createChain({ ...cape, rest: 92 }),
    band: createChain({ count: 5, length: 13, stiff: 0.08, gravity: 0.6, rest: 150 }),
    bandLow: createChain({ count: 5, length: 11, stiff: 0.1, gravity: 0.7, rest: 125 }),
  };
}

export function swing(cloth, bones, wind, repeats) {
  const { spine, pose } = bones;
  const at = local(bones.head, bones.headAngle);
  return {
    back: cloth.back(spine(-5.5, -14), pose.lean, wind, repeats),
    front: cloth.front(spine(0, -14), pose.lean, wind, repeats),
    band: cloth.band(at(-6.4, -10), bones.headAngle, wind, repeats),
    bandLow: cloth.bandLow(at(-6, -9), bones.headAngle, wind, repeats),
  };
}

export function draw(painter, bones, cloth, { expression = 'fierce' } = {}) {
  const { spine, near, far, nearLeg, farLeg, pose } = bones;
  drawQuiver(painter, spine);
  drawPanel(painter, cloth.back, cloth.front, greenCloth, {
    flare: [-0.9, 0.2],
    trim: GOLD_LINE,
    light: -0.04,
    width: [6, 13],
  });
  drawArm(painter, far, false, ARM);
  drawLeg(painter, farLeg, false, LEG);
  drawLeg(painter, nearLeg, true, LEG);
  for (const leg of [farLeg, nearLeg]) {
    ring(painter, leg.knee, leg.ankle, 0.34, 3, GOLD_DARK);
    painter.oval(add(leg.knee, [1, 0]), 2, 2.4, 0, leather);
  }
  painter.shape(
    [
      spine(-5.4, -15),
      spine(5.6, -15),
      spine(6, -4),
      spine(7, 5),
      spine(1, 6.4),
      spine(-6, 5),
      spine(-6, -4),
    ],
    white,
    {
      bevel: 4,
      folds: (x) => Math.sin(x * 1.3) * 0.3,
    },
  );
  const vest = painter.shape(
    [
      spine(-6, -15.4),
      spine(0, -16),
      spine(2.6, -9),
      spine(2, -2),
      spine(-5.6, -2),
      spine(-6.4, -8),
    ],
    leather,
    { bevel: 3.4 },
  );
  painter.line([spine(0.4, -15), spine(2, -9), spine(1.4, -2.6)], GOLD_DARK, { over: [vest] });
  painter.line([spine(-5.6, -13), spine(5.6, -4)], ['#3a1c14', '#6d3e28'].map(rgb), { width: 2 });
  painter.limb(spine(-5.4, -2.4), spine(6, -2.4), 1.5, 1.5, leather);
  painter.oval(spine(2.4, -2.4), 1.7, 1.6, 0, gold);
  painter.shape([spine(-7, -1), spine(-2.6, -1), spine(-2.8, 3.4), spine(-7, 3.4)], leather, {
    bevel: 1.6,
  });
  // Thick scarf that is also the hood
  painter.oval(spine(-3.6, -16.2), 5, 3, pose.lean + 14, greenCloth, { light: () => -0.05 });
  painter.limb(spine(-4.6, -15.4), spine(5.6, -14.6), 3, 2.6, greenCloth);
  painter.shape([spine(1.6, -14), spine(5.6, -14), spine(5, -7.6), spine(2.6, -9)], greenCloth, {
    bevel: 1.6,
  });

  painter.zoom(HEAD_SIZE, bones.head, () => drawHead(painter, bones, cloth, expression));
  drawBow(painter, far, near, pose.other, pose.pull);
  painter.oval(far.hand, 2, 2, 0, leather, { light: () => -0.05 });
  drawArm(painter, near, true, ARM);
  painter.oval(add(near.shoulder, [0, -0.4]), 3.6, 3, 0, leather);
  ring(painter, near.elbow, near.hand, 0.2, 2.5, GOLD_DARK);
}

function drawQuiver(painter, spine) {
  for (const [u, v] of [
    [-10.4, -19],
    [-8.6, -20.4],
    [-6.8, -19.4],
  ]) {
    painter.limb(spine(u + 3, v + 8), spine(u, v), 0.6, 0.6, wood);
    painter.limb(spine(u + 0.6, v + 1.6), spine(u - 0.4, v - 1.6), 1.2, 0.6, greenCloth, {
      light: () => 0.3,
    });
  }
  painter.limb(spine(-8, -14), spine(-2, -1), 3, 2.6, leather);
}

function drawBow(painter, { hand: grip }, { hand: fingers }, angle, pull) {
  const at = local(grip, angle);
  const bent = pull * 2.4;
  const tips = [at(-4 - bent, -19 + bent), at(-4 - bent, 19 - bent)];
  const nock = pull > 0.05 ? fingers : mix(...tips, 0.5);
  painter.line([tips[0], nock], ['#e8fff0', '#a8d8b8'].map(rgb));
  painter.line([nock, tips[1]], ['#a8d8b8', '#e8fff0'].map(rgb));
  painter.line([...tips.slice(0, 1), nock, tips[1]], [rgb('#dff5e4')]);
  painter.strand(
    [tips[0], at(1.6, -13), at(2.6, -6), at(0, 0), at(2.6, 6), at(1.6, 13), tips[1]],
    [0.8, 1.6, 1.5, 1.7, 1.5, 1.6, 0.8],
    wood,
  );
  painter.strand([at(-1.6, -16.6), at(2, -12), at(3, -7)], [0.6, 0.9, 0.4], gold);
  painter.strand([at(-1.6, 16.6), at(2, 12), at(3, 7)], [0.6, 0.9, 0.4], gold);
  if (pull <= 0.05) return;
  const [dx, dy] = [grip[0] - fingers[0], grip[1] - fingers[1]];
  const far = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / far, dy / far];
  const tip = [grip[0] + ux * 9, grip[1] + uy * 9];
  painter.line([fingers, tip], ['#d8ffb0', '#8cf060'].map(rgb));
  painter.shape(
    [add(tip, [ux * 4, uy * 4]), add(tip, [-uy * 1.9, ux * 1.9]), add(tip, [uy * 1.9, -ux * 1.9])],
    greenCloth,
    { bevel: 1, light: () => 0.6 },
  );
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
  painter.strand(cloth.band, [1.6, 1.7, 1.3, 0.5], greenCloth);
  painter.strand(cloth.bandLow, [1.4, 1.5, 1.1, 0.5], greenCloth, { light: () => -0.08 });
  painter.oval(at(-1.4, -8.6), 7, 6.8, turn, silverHair, { light: () => -0.14 });
  h(
    [
      [-5, -6.4],
      [-7.4, -4.4],
      [-9.2, -4.6],
    ],
    [2.4, 1.5, 0.3],
  );
  h(
    [
      [-4.4, -5],
      [-5.8, -2.4],
      [-7, -1.4],
    ],
    [2.1, 1.4, 0.3],
  );
  drawFace(painter, bones, { eyes: '#6fe06a', brow: '#6d6a90', expression });
  painter.line(
    [at(-6.6, -9.6), at(0, -10.4), at(6.4, -10)],
    ['#153a2d', '#377c52', '#5ba36c'].map(rgb),
    { width: 2.4 },
  );
  painter.oval(at(3.6, -10.2), 1.2, 1.2, 0, gold, { shadow: false });
  h(
    [
      [-4.4, -11.6],
      [-4.8, -8],
      [-3.6, -4.4],
    ],
    [2.7, 2, 0.4],
  );
  h(
    [
      [-3, -12.6],
      [-7.4, -13.4],
      [-10.4, -11.6],
    ],
    [2.9, 2, 0.3],
  );
  h(
    [
      [-3, -13.2],
      [-6.4, -16],
      [-9, -16],
    ],
    [2.7, 1.8, 0.3],
  );
  painter.oval(at(0, -12.6), 6.5, 3.9, turn - 4, silverHair, { shadow: false });
  h(
    [
      [0, -15],
      [1.4, -19.4],
      [6, -20.4],
      [8, -17.6],
    ],
    [1.8, 1.3, 1, 0.3],
  );
  h(
    [
      [3, -13.6],
      [8, -12.6],
      [9, -8.6],
    ],
    [2.5, 1.8, 0.3],
  );
  h(
    [
      [1.4, -13.4],
      [5, -11.6],
      [5.4, -8.4],
    ],
    [2.5, 1.7, 0.4],
  );
  h(
    [
      [-1, -13.2],
      [0.6, -10.4],
      [-0.6, -7.4],
    ],
    [2.5, 1.8, 0.4],
  );
}
