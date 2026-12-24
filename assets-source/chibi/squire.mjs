// The Squire: honey-brown wind-blown hair, a sea-green scarf, a cream tunic and a small sun shield.
import { material, rgb } from '../render/paint.mjs';
import { gold, leather, steel, white } from './materials.mjs';
import { arm, leg } from './rig.mjs';

const hair = material('4a2320 74382a a85c35 d98a48 f6b96a ffe2a4', { shine: 0.2, ambient: 0.3 });
const tunic = material('6d5570 a48a98 d6c2bd f5e8d6 fffaf0', { ambient: 0.46 });
const teal = material('0d3440 125a63 1d8d8c 3fc0b2 8ae9d0', { ambient: 0.36 });
const trousers = material('2b2350 40367a 5c54a4 8480cc', { ambient: 0.42 });
const blade = material('4c6a94 86aacb c2dcec f0fbff ffffff', { shine: 0.5, ambient: 0.4 });

export const id = 'squire';
export const look = {
  hair,
  eyes: '#35b8c8',
  brow: '#8a4a2c',
  /** Where the face ends at the sides. */
  open: 1.42,
  /** Uneven tips over the forehead. */
  fringe: (a) => 0.37 - 0.2 * Math.abs(Math.sin(a * 3.1 + 0.7)) + 0.1 * Math.cos(a * 2),
  tufts: [
    [[1, 11.5, 0], [-3.5, 18.5, 3], 2],
    [[0, 11.5, -2], [4.5, 17, -4], 1.8],
    [[-10.5, 1, -1.5], [-14.5, -6.5, 0.5], 2.8],
    [[10.5, 1, -1.5], [14.5, -6.5, 0.5], 2.8],
    [[-9, -3, -7], [-12, -10, -9], 2.8],
    [[9, -3, -7], [12, -10, -9], 2.8],
    [[-3, -5, -10], [-4, -12, -11.5], 3],
    [[4, -5, -10], [5, -11.5, -11.5], 3],
    [[-11, 5, -4], [-16, 4.5, -6], 2.2],
    [[11, 5, -4], [16, 4.5, -6], 2.2],
  ],
};

/** A point from the hand along the blade. aim: angle around the body, 0 = ahead. rise: up. */
const along = (hand, aim, rise, far) => [
  hand[0] + Math.sin(aim) * Math.cos(rise) * far,
  hand[1] + Math.sin(rise) * far,
  hand[2] + Math.cos(aim) * Math.cos(rise) * far,
];

export function drawBody(painter, view, add, pose) {
  const { right, left, feet, lift = [0, 0], cape = 0, bob = 0, lean = 0 } = pose;
  leg(painter, view, add, 1, feet, lift[0], { cloth: trousers, boot: leather });
  leg(painter, view, add, -1, -feet, lift[1], { cloth: trousers, boot: leather });

  // A short cape on the back
  add([0, 12, -5], () => {
    const p = (x, y, z) => view.at([x, y + bob, z]);
    const away = -5.5 - cape * 5;
    painter.shape(
      [
        p(-5, 19, -2.6),
        p(5, 19, -2.6),
        p(8, 7 + cape * 2, away),
        p(3, 5.4 + cape * 2.6, away - 1),
        p(-3, 6 + cape * 2.6, away - 1),
        p(-8, 7 + cape * 2, away),
      ],
      teal,
      { bevel: 2.6, folds: (x) => Math.sin(x * 1.1) * 0.5 },
    );
  });

  add([0, 12, 0], () => {
    const top = view.at([0, 17.5 + bob, lean * 1.6]);
    const low = view.at([0, 9.6 + bob, 0]);
    painter.limb(top, low, 5.6, 7.2, tunic, { bulge: 0.3 });
    const belt = view.at([0, 11.6 + bob, 0]);
    painter.oval([belt[0], belt[1]], 7, 2.1, 0, leather, { shadow: false });
    if (view.fy > -0.3) {
      const buckle = view.at([0, 11.2 + bob, 6.6]);
      painter.oval(buckle, 1.7, 1.6, 0, gold, { shadow: false });
      const chest = view.at([0, 16.6 + bob, 4.4 + lean]);
      painter.oval([chest[0], chest[1]], 4.6 * (0.55 + 0.45 * Math.max(0, view.fy)), 3.2, 0, steel);
    }
  });
  // The scarf
  add(
    [0, 19, 0],
    () => {
      const neck = view.at([0, 20.6 + bob, lean * 2]);
      painter.oval([neck[0], neck[1] + 0.6], 7.2, 3.4, 0, teal);
      const knot = view.at([2.6, 18.6 + bob, 6 + lean]);
      if (view.near([2.6, 0, 6]) > 0)
        painter.limb(knot, [knot[0] + 0.6, knot[1] + 4.2], 1.9, 1.5, teal);
    },
    2,
  );

  const sleeve = { sleeve: tunic, glove: leather };
  arm(painter, view, add, 1, right.hand, sleeve, right.extra ?? 0);
  arm(painter, view, add, -1, left.hand, sleeve, 0);

  const sword = (from, to) => along(right.hand, right.aim, right.rise, from + (to ?? 0));
  add(
    sword(8),
    () => {
      const point = (far) => view.at(sword(far));
      const [guard, tip] = [point(3.2), point(19)];
      painter.limb(point(-1.6), guard, 1.1, 1.1, leather);
      const size = Math.hypot(tip[0] - guard[0], tip[1] - guard[1]);
      if (size > 2) {
        const [nx, ny] = [-(tip[1] - guard[1]) / size, (tip[0] - guard[0]) / size];
        const near = point(16.4);
        painter.shape(
          [
            [guard[0] + nx * 1.9, guard[1] + ny * 1.9],
            [near[0] + nx * 1.9, near[1] + ny * 1.9],
            tip,
            [near[0] - nx * 1.9, near[1] - ny * 1.9],
            [guard[0] - nx * 1.9, guard[1] - ny * 1.9],
          ],
          blade,
          { bevel: 1.4 },
        );
        painter.limb(
          [guard[0] + nx * 3.2, guard[1] + ny * 3.2],
          [guard[0] - nx * 3.2, guard[1] - ny * 3.2],
          1.2,
          1.2,
          gold,
        );
      }
    },
    right.extra ?? 0.5,
  );

  // The round shield looks outwards from the left arm
  const shield = [left.hand[0] - 1.8, left.hand[1] + 1, left.hand[2] + 0.4];
  add(
    shield,
    () => {
      const outward = view.near([-1, 0, 0.35]); // 1 = turned to the camera
      const wide = Math.max(1.7, Math.abs(outward) * 5.8);
      const middle = view.at(shield);
      painter.oval(middle, wide + 0.9, 6.4, 0, gold);
      if (outward > -0.15) {
        painter.oval(middle, wide, 5.4, 0, teal);
        if (wide > 3) {
          painter.oval(middle, wide * 0.42, 2.4, 0, gold, { shadow: false });
          painter.line(
            [
              [middle[0] - wide * 0.8, middle[1]],
              [middle[0] + wide * 0.8, middle[1]],
            ],
            [rgb('#f6da78')],
            { width: 1 },
          );
        }
      } else painter.oval(middle, wide, 5.4, 0, leather);
    },
    1.5,
  );
  void white;
}

const TAU = Math.PI * 2;
const rest = {
  right: { hand: [8.6, 10.5, 1.5], aim: 0.35, rise: -0.5 },
  left: { hand: [-8.6, 11, 1.5] },
  feet: 0,
};
const mix = (a, b, t) => a + (b - a) * t;
/** The right hand on a circle around the body. aim: 0 = ahead, + = to its right. */
const swing = (aim, height, far, rise) => ({
  hand: [Math.sin(aim) * far + 1.5, height, Math.cos(aim) * far],
  aim,
  rise,
  extra: 3,
});

const walk = (i, count) => {
  const t = (i / count) * TAU;
  const s = Math.sin(t);
  return {
    ...rest,
    feet: s * 5.4,
    lift: [Math.max(0, Math.cos(t)) * 2.8, Math.max(0, -Math.cos(t)) * 2.8],
    right: { hand: [8.6, 11, 1.5 - s * 4], aim: 0.3, rise: -0.35 },
    left: { hand: [-8.6, 11.5, 1.5 + s * 4] },
    bob: Math.abs(Math.cos(t)) * 1.6 - 0.4,
    sway: s * 0.5,
    cape: 0.45 + 0.2 * Math.sin(t * 2),
    lean: 0.35,
  };
};

/** id: { count, frameRate, pose(i) }. Attack frames follow the timing of the skill in the game. */
export const clips = {
  idle: {
    count: 8,
    frameRate: 6,
    pose: (i) => {
      const b = Math.sin((i / 8) * TAU) * 0.5;
      return {
        ...rest,
        bob: b - 0.3,
        cape: 0.1 + b * 0.12,
        right: { ...rest.right, hand: [8.6, 10.5 + b * 0.6, 1.5] },
        left: { hand: [-8.6, 11 + b * 0.6, 1.5] },
        expression: i === 6 ? 'blink' : 'smile',
      };
    },
  },
  walk: { count: 8, frameRate: 13, pose: (i) => walk(i, 8) },
  // 2 frames back, 1 hit, 3 to end
  swing: {
    count: 6,
    frameRate: null,
    pose: (i) => {
      const aim = [2.1, 2.4, 0.3, -1.1, -1.4, -0.7][i];
      return {
        ...rest,
        feet: [-1, -3, 4, 5, 4, 2][i],
        right: swing(aim, [15, 16, 14, 12, 12, 11][i], 8.5, [0.7, 0.8, 0.1, -0.15, -0.2, -0.3][i]),
        left: { hand: [-8, 12, -2] },
        lean: [-0.6, -0.8, 1.6, 1.4, 1, 0.4][i],
        cape: [0.2, 0.2, 0.9, 0.8, 0.5, 0.3][i],
        expression: i < 4 ? 'shout' : 'fierce',
      };
    },
  },
  // 4 frames of gathering, 2 of the strike, 4 to end
  crescent: {
    count: 10,
    frameRate: null,
    pose: (i) => {
      const gather = i < 4;
      const aim = gather ? mix(1.6, 2.7, i / 3) : [0.6, -1.5, -2, -1.9, -1.5, -0.8][i - 4];
      return {
        ...rest,
        feet: gather ? mix(-1, -5, i / 3) : [5, 6.5, 6.5, 6, 4, 2][i - 4],
        right: gather
          ? { ...swing(aim, mix(14, 19, i / 3), 8, 0.9), extra: 1 }
          : swing(
              aim,
              [15, 12, 11.5, 11.5, 11, 10.5][i - 4],
              9,
              [0.1, -0.05, 0, -0.1, -0.2, -0.3][i - 4],
            ),
        left: { hand: gather ? [-7, 13, 4] : [-8, 12, -3] },
        bob: gather ? -1.4 - i * 0.3 : [1.5, 0.5, -0.8, -0.8, -0.4, 0][i - 4],
        lean: gather ? -1 : [1.8, 2.2, 2, 1.6, 1, 0.4][i - 4],
        cape: gather ? 0.3 + i * 0.12 : [1.2, 1.4, 1.1, 0.8, 0.5, 0.3][i - 4],
        expression: gather ? 'fierce' : i < 8 ? 'shout' : 'smile',
      };
    },
  },
  hurt: {
    count: 1,
    frameRate: null,
    pose: () => ({
      ...rest,
      right: { hand: [10, 14, -2], aim: 1, rise: 0.4 },
      left: { hand: [-10, 14, -2] },
      feet: -2,
      lean: -1.6,
      cape: 0.1,
      expression: 'hurt',
    }),
  },
  // Sinks to the knees
  defeated: {
    count: 4,
    frameRate: 7,
    pose: (i) => ({
      ...rest,
      right: { hand: [9, mix(11, 5, i / 3), 3], aim: 0.9, rise: -0.25 },
      left: { hand: [-8, mix(11, 5, i / 3), 4] },
      bob: -i * 2.2,
      lean: i * 0.8,
      feet: i * 0.6,
      expression: i === 0 ? 'hurt' : 'faint',
    }),
  },
};
