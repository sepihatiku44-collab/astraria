// Pella, the Harbor Guide: mint hair in two loose buns, a navy sailor coat, a cap and a lantern.
import { material } from '../render/paint.mjs';
import { gold, leather, white } from './materials.mjs';
import { arm, leg } from './rig.mjs';

const hair = material('2c4a5e 3f7684 62aba6 8fdcc4 c4f7dc f0fff2', {
  shine: 0.25,
  ambient: 0.36,
});
const navy = material('171c46 232c6a 34429a 5266c4 88a0ea', { ambient: 0.36 });
const coral = material('7a2440 b43f52 e86a68 ff9c8c ffd0bc', { ambient: 0.42 });
const glass = material('c87c14 f8b838 ffe684 fffbdc ffffff', { ambient: 0.8 });

export const id = 'harbor-guide';
export const look = {
  hair,
  eyes: '#f08a3c',
  brow: '#3f7684',
  open: 1.36,
  fringe: (a) => 0.22 - 0.16 * Math.cos(a * 5) + 0.12 * Math.abs(a),
  tufts: [
    [[-9.6, 2, 3], [-11, -9, 4], 2.7],
    [[9.6, 2, 3], [11, -9, 4], 2.7],
    [[-6, -4, -9], [-7, -11, -10], 3.2],
    [[6, -4, -9], [7, -11, -10], 3.2],
    [[0, -4, -11], [0, -12, -11], 3.4],
  ],
  wear(painter, view, add, { local, HEAD_R }) {
    for (const side of [-1, 1]) {
      const bun = [side * 11.6, 5.4, -4.5];
      add(bun, () => {
        painter.oval(local(bun), 5, 4.7, 0, hair);
        painter.oval(local([side * 9, 4, -3.2]), 1.7, 2.2, 0, coral, { shadow: false });
      });
    }
    // The cap sits on top
    add(
      [0, 9, 0],
      () => {
        const [x, y] = local([0, 8.6, -1]);
        painter.oval([x, y], HEAD_R[0] * 0.84, 4.6, 0, navy);
        painter.oval([x, y - 3], HEAD_R[0] * 0.92, 5, 0, white);
        if (view.fy > -0.3) {
          const badge = local([0, 8.2, 9.4]);
          painter.oval([badge[0], badge[1] - 0.6], 1.9, 1.9, 0, gold);
        }
      },
      12,
    );
  },
};

export function drawBody(painter, view, add, pose) {
  const { bob = 0, right, left } = pose;
  leg(painter, view, add, 1, 0, 0, { cloth: white, boot: leather });
  leg(painter, view, add, -1, 0, 0, { cloth: white, boot: leather });
  add([0, 12, 0], () => {
    const p = (x, y, z = 0) => view.at([x, y + bob, z]);
    painter.limb(p(0, 17.5), p(0, 9), 5.5, 7.8, navy, { bulge: 0.2 });
    const hem = p(0, 7.6);
    painter.oval(hem, 7.6, 2.2, 0, gold, { shadow: false, cut: (u, v) => v < 0.1 });
    if (view.fy > -0.3) {
      for (const y of [16, 13, 10])
        painter.oval(p(0, y, 6.4), 0.9, 0.9, 0, gold, { shadow: false });
    }
  });
  add(
    [0, 19, 0],
    () => {
      const neck = view.at([0, 20.4 + bob, 0]);
      painter.oval([neck[0], neck[1] + 0.8], 7, 3.2, 0, white);
      const bow = view.at([0, 18.4 + bob, 6]);
      if (view.fy > -0.3) {
        painter.oval([bow[0] - 2.2, bow[1]], 2.3, 1.6, 20, coral);
        painter.oval([bow[0] + 2.2, bow[1]], 2.3, 1.6, -20, coral);
      }
    },
    2,
  );
  arm(painter, view, add, 1, right, { sleeve: navy, glove: white }, 1);
  arm(painter, view, add, -1, left, { sleeve: navy, glove: white });
  const lantern = [left[0], left[1] - 5.4, left[2] + 0.4];
  add(
    lantern,
    () => {
      const [x, y] = view.at(lantern);
      painter.limb([x, y - 5], [x, y - 3], 0.6, 0.6, leather);
      painter.oval([x, y], 3.4, 3.8, 0, glass);
      painter.oval([x, y - 3.4], 2.8, 1.2, 0, gold);
      painter.oval([x, y + 3.6], 2.8, 1.2, 0, gold);
    },
    1.4,
  );
}

const TAU = Math.PI * 2;
export const clips = {
  idle: {
    count: 8,
    frameRate: 5,
    pose: (i) => {
      const b = Math.sin((i / 8) * TAU) * 0.5;
      return {
        right: [8.6, 10.6 + b * 0.5, 2],
        left: [-8.6, 12.4 + b * 0.5, 3],
        bob: b - 0.3,
        expression: i === 5 ? 'blink' : 'smile',
      };
    },
  },
  // Waves and talks
  talk: {
    count: 8,
    frameRate: 8,
    pose: (i) => {
      const w = Math.sin((i / 8) * TAU);
      return {
        right: [11.5 + w * 2.4, 23, 3.5],
        left: [-8.6, 12.4, 3],
        bob: Math.abs(w) * 0.8 - 0.3,
        sway: w * 0.4,
        expression: i % 4 < 2 ? 'talk' : i > 5 ? 'happy' : 'smile',
      };
    },
  },
};
