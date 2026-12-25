// Every movement of the figure. All layers of all gear are drawn from this one table, so they always
// have the same frames. The game reads the same numbers from packages/content/src/rig.ts.
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

/** hand = where it is. aim, rise = where a weapon points: around the body (0 = ahead), and up. */
const rest = {
  right: { hand: [11.2, 20.5, 2], aim: 0.45, rise: -0.6 },
  left: { hand: [-11.2, 21, 2] },
};

/** The right hand on a circle around the shoulders. */
const swing = (aim, height, far, rise) => ({
  hand: [Math.sin(aim) * far + 3.4, height, Math.cos(aim) * far],
  aim,
  rise,
});

const walk = (i, count) => {
  const t = (i / count) * TAU;
  const s = Math.sin(t);
  return {
    stride: s * 6.4,
    lift: [Math.max(0, Math.cos(t)) * 4, Math.max(0, -Math.cos(t)) * 4],
    right: { hand: [10.6, 21.5 + Math.abs(s), 2 - s * 5.4], aim: 0.35, rise: -0.4 },
    left: { hand: [-10.6, 21.5 + Math.abs(s), 2 + s * 5.4] },
    bob: Math.abs(Math.cos(t)) * 1.6 - 0.6,
    sway: s * 0.5,
    twist: s * 0.16,
    wind: 0.42 + 0.14 * Math.sin(t * 2),
    lean: 0.5,
  };
};

/** wind: how far cloth flies back, 0 to 1.5. Attack frames follow the timing of the skill. */
export const clips = {
  idle: {
    count: 8,
    frameRate: 6,
    pose: (i) => {
      const breath = Math.round(Math.sin((i / 8) * TAU) * 2) / 4;
      return {
        bob: breath - 0.3,
        wind: 0.06 + breath * 0.08,
        right: { ...rest.right, hand: [11.2, 20.5 + breath * 0.7, 2] },
        left: { hand: [-11.2, 21 + breath * 0.7, 2] },
        expression: i === 6 ? 'blink' : 'smile',
      };
    },
  },
  walk: { count: 8, frameRate: 13, pose: (i) => walk(i, 8) },
  // 2 frames back, 1 hit, 3 to end
  swing: {
    count: 6,
    frameRate: 12,
    pose: (i) => {
      const aim = [2, 2.3, 0.3, -1, -1.3, -0.6][i];
      return {
        stride: [-2, -4, 6, 7, 5, 3][i],
        right: swing(aim, [31, 33, 28, 24, 23, 21][i], 12, [0.7, 0.8, 0.1, -0.2, -0.25, -0.4][i]),
        left: {
          hand: [
            [-10, 24, 5],
            [-10, 25, 6],
            [-11, 24, -3],
            [-11, 24, -5],
            [-11, 23, -4],
            [-11, 22, 0],
          ][i],
        },
        lean: [-0.7, -1, 1.8, 1.7, 1.2, 0.5][i],
        twist: [0.4, 0.55, -0.35, -0.5, -0.4, -0.15][i],
        bob: [-0.6, -1, -1.4, -1.6, -1, -0.4][i],
        wind: [0.2, 0.15, 0.95, 0.85, 0.5, 0.25][i],
        expression: i < 4 ? 'shout' : 'fierce',
      };
    },
  },
  // 4 frames of gathering, 2 of the strike, 4 to end
  crescent: {
    count: 10,
    frameRate: 12,
    pose: (i) => {
      const gather = i < 4;
      const aim = gather ? mix(1.6, 2.5, i / 3) : [0.6, -1.3, -1.8, -1.7, -1.3, -0.6][i - 4];
      return {
        stride: gather ? mix(-2, -7, i / 3) : [7, 9, 9, 8, 5, 3][i - 4],
        right: gather
          ? swing(aim, mix(27, 36, i / 3), 12, 0.95)
          : swing(
              aim,
              [30, 25, 24, 24, 23, 21][i - 4],
              12.5,
              [0.15, -0.1, 0, -0.1, -0.25, -0.4][i - 4],
            ),
        left: { hand: gather ? [-8, 26, mix(6, 9, i / 3)] : [-11, 25, -6] },
        bob: gather ? -1.6 - i * 0.6 : [0.6, -1.4, -2.4, -2.2, -1.2, -0.4][i - 4],
        lean: gather ? -1.2 : [2, 2.4, 2.2, 1.8, 1, 0.4][i - 4],
        twist: gather ? 0.3 + i * 0.12 : [-0.4, -0.6, -0.6, -0.5, -0.3, -0.1][i - 4],
        wind: gather ? 0.3 + i * 0.14 : [1.3, 1.4, 1.1, 0.8, 0.5, 0.25][i - 4],
        expression: gather ? 'fierce' : i < 8 ? 'shout' : 'smile',
      };
    },
  },
  // 2 frames down behind the shield, 2 of holding it up, 2 to end
  brace: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      left: {
        hand: [
          [-9, 23, 7],
          [-6, 21, 10],
          [-5, 32, 12],
          [-5, 33, 12],
          [-8, 28, 8],
          [-10, 23, 4],
        ][i],
      },
      right: {
        hand: [12.5, [21, 20, 24, 24, 22, 21][i], [-2, -4, -5, -5, -2, 1][i]],
        aim: [0.6, 0.9, 1.2, 1.2, 0.8, 0.5][i],
        rise: [-0.5, -0.4, 0.1, 0.1, -0.3, -0.5][i],
      },
      stride: [-2, -4, 4, 4, 3, 1][i],
      bob: [-1.6, -3, 0.4, 0, -0.4, -0.3][i],
      lean: [-0.4, -0.8, 0.9, 0.9, 0.5, 0.2][i],
      wind: [0.2, 0.15, 1.1, 0.9, 0.5, 0.2][i],
      expression: i < 2 ? 'fierce' : i < 4 ? 'shout' : 'fierce',
    }),
  },
  // 2 frames behind the shield, then the whole body goes into the blow
  bash: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      left: {
        hand: [
          [-9, 25, 1],
          [-9, 26, -2],
          [-3, 28, 15],
          [-2, 28, 15.5],
          [-6, 26, 11],
          [-10, 23, 5],
        ][i],
      },
      right: {
        hand: [12.5, [22, 22, 25, 25, 23, 21][i], [0, 2, -7, -7, -4, 0][i]],
        aim: [0.8, 0.9, 1.7, 1.7, 1.1, 0.6][i],
        rise: [-0.3, -0.2, 0, 0, -0.3, -0.5][i],
      },
      stride: [-3, -5, 8, 9, 6, 2][i],
      bob: [-1.6, -2.4, -1.4, -1.6, -1, -0.4][i],
      lean: [-0.8, -1.2, 2.4, 2.5, 1.4, 0.4][i],
      twist: [-0.3, -0.45, 0.5, 0.55, 0.3, 0.1][i],
      wind: [0.2, 0.15, 1.3, 1.1, 0.6, 0.25][i],
      expression: i < 2 ? 'fierce' : i < 4 ? 'shout' : 'fierce',
    }),
  },
  // The blade goes up to the sun and stays there for a moment
  rally: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      right: {
        hand: [
          [11, 23, 5],
          [10, 25, 6],
          [15.5, 46, 1],
          [16, 48, 0],
          [16, 47, 0],
          [13, 32, 4],
        ][i],
        aim: [0.3, 0.2, 0.1, 0.1, 0.1, 0.4][i],
        rise: [-0.2, 0.3, 1.45, 1.5, 1.45, 0.4][i],
      },
      left: {
        hand: [
          [-10, 22, 3],
          [-8, 24, 6],
          [-13, 24, -3],
          [-13, 25, -4],
          [-13, 24, -3],
          [-11, 22, 1],
        ][i],
      },
      stride: [0, -1, 3, 4, 3, 1][i],
      bob: [-1.4, -2.6, 1, 1.4, 1, -0.2][i],
      lean: [0.3, 0.7, -0.7, -0.9, -0.7, 0][i],
      wind: [0.15, 0.1, 1, 1.2, 0.8, 0.3][i],
      expression: i < 2 ? 'blink' : i < 5 ? 'shout' : 'happy',
    }),
  },
  // Two frames until the string is at the cheek. The arrow leaves in frame 2
  shoot: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      right: {
        hand: [
          [6, 28, 11],
          [4, 32, 14],
          [4, 32.5, 14],
          [4, 32, 13.5],
          [6, 29, 11],
          [9, 24, 6],
        ][i],
        aim: 0,
        rise: [1.5, 1.57, 1.57, 1.6, 1.5, 1.35][i],
      },
      left: {
        hand: [
          [0, 29, 9],
          [-5, 34, -1.5],
          [-9, 33, -5],
          [-10, 31, -5],
          [-10, 26, -1],
          [-11, 22, 1],
        ][i],
      },
      string: [0.35, 1, 0, 0, 0, 0][i],
      arrow: i < 2,
      stride: [-2, -4, -4, -4, -3, -1][i],
      twist: [0.2, 0.45, 0.35, 0.3, 0.2, 0.05][i],
      lean: [0, -0.6, -1, -0.7, -0.3, 0][i],
      bob: [-0.6, -1, -0.8, -0.8, -0.5, -0.3][i],
      wind: [0.2, 0.2, 0.9, 0.7, 0.4, 0.2][i],
      expression: i < 4 ? 'fierce' : 'smile',
    }),
  },
  // Two frames of gathering above the shoulder, then everything goes forward
  cast: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      right: {
        hand: [
          [12, 28, -2],
          [13, 33, -4],
          [6, 32, 14],
          [5, 32, 14.5],
          [7, 29, 11],
          [10, 23, 5],
        ][i],
        aim: [0.4, 0.2, 0, 0, 0.1, 0.4][i],
        rise: [1.4, 1.75, 0.75, 0.7, 0.95, 1.2][i],
      },
      left: {
        hand: [
          [-8, 27, 9],
          [-6, 30, 12],
          [-13, 28, -2],
          [-13, 28, -3],
          [-12, 25, -1],
          [-11, 22, 1],
        ][i],
      },
      stride: [-2, -4, 6, 6, 4, 1][i],
      twist: [0.3, 0.45, -0.3, -0.35, -0.2, 0][i],
      lean: [-0.5, -0.9, 1.6, 1.6, 0.9, 0.2][i],
      bob: [-0.4, 0.6, -1.4, -1.5, -0.9, -0.3][i],
      wind: [0.3, 0.4, 1.2, 1, 0.5, 0.2][i],
      expression: i < 2 ? 'blink' : i < 4 ? 'shout' : 'smile',
    }),
  },
  // Gathers, jumps, and drives the blade into the ground in frame 5
  nova: {
    count: 9,
    frameRate: 12,
    pose: (i) => {
      const high = [0, 0, 5, 9, 7, 0, 0, 0, 0][i];
      return {
        right: {
          hand: [
            [9, 24, 6],
            [8, 27, 7],
            [14.5, 50, 1],
            [15, 56, -1],
            [14, 52, 4],
            [4, 17, 12],
            [4, 16, 12],
            [5, 17, 12],
            [9, 20, 6],
          ][i],
          aim: [0.3, 0.2, 0, 0, 0, 0, 0, 0.1, 0.4][i],
          rise: [0.3, 0.7, 1.5, 1.7, 1.2, -1.15, -1.2, -1.15, -0.7][i],
        },
        left: {
          hand: [
            [-8, 24, 6],
            [-7, 26, 7],
            [-6, 40, 4],
            [-5, 46, 3],
            [-6, 42, 6],
            [-13, 20, -3],
            [-13, 21, -4],
            [-12, 21, -2],
            [-11, 21, 1],
          ][i],
        },
        lift: [high * 0.9 + (high ? 2 : 0), high * 0.9 + (high ? 4 : 0)],
        stride: [-1, -2, 2, 3, 3, 6, 7, 5, 2][i],
        bob: [-1.6, -3, high, high, high, -5.6, -5.8, -4, -1.4][i],
        lean: [0.2, 0.4, -0.8, -1.2, 0.6, 2.6, 2.6, 1.8, 0.6][i],
        wind: [0.2, 0.3, 0.5, 0.8, 1.4, 1.5, 1.2, 0.7, 0.3][i],
        expression: i < 2 ? 'fierce' : i < 7 ? 'shout' : 'smile',
      };
    },
  },
  // Both hands on the grip. 2 frames up behind the shoulder, then all the weight comes round
  cleave: {
    count: 6,
    frameRate: 12,
    pose: (i) => {
      const aim = [2.2, 2.6, 0.25, -1.1, -1.5, -0.6][i];
      const height = [33, 37, 27, 22, 21, 21][i];
      const right = swing(
        aim,
        height,
        [9, 8, 13, 12, 11, 10][i],
        [0.9, 1.1, 0, -0.2, -0.25, -0.4][i],
      );
      const [x, y, z] = right.hand;
      const back = 4.6 * Math.cos(right.rise);
      const left = [
        x - Math.sin(aim) * back - 1,
        y - Math.sin(right.rise) * 4.6,
        z - Math.cos(aim) * back + 1,
      ];
      return {
        right,
        left: { hand: i < 5 ? left : [-10, 22, 3] },
        stride: [-4, -6, 8, 9, 7, 3][i],
        lean: [-0.9, -1.3, 2.2, 2.4, 1.6, 0.5][i],
        twist: [0.45, 0.65, -0.3, -0.6, -0.55, -0.15][i],
        bob: [-0.8, 0.2, -2, -2.6, -1.8, -0.4][i],
        wind: [0.2, 0.2, 1.3, 1.2, 0.7, 0.25][i],
        expression: i < 2 ? 'fierce' : i < 4 ? 'shout' : 'fierce',
      };
    },
  },
  // 2 frames with both arms open, then the right hand cuts, then the left, then both are crossed
  twin: {
    count: 6,
    frameRate: 12,
    pose: (i) => {
      const other = ({ hand: [x, y, z], aim, rise }) => ({ hand: [-x, y, z], aim: -aim, rise });
      const open = swing(1.9, 28, 11, 0.5);
      const across = swing(-0.9, 25, 13, -0.1);
      const crossed = swing(-0.35, 24, 12, 0.35);
      const [right, left] = [
        [swing(1.3, 24, 11, 0.2), swing(1.3, 24, 11, 0.2)],
        [open, open],
        [across, open],
        [open, across],
        [crossed, crossed],
        [swing(0.5, 21, 9, -0.4), swing(0.5, 21, 9, -0.4)],
      ][i];
      return {
        right,
        left: other(left),
        stride: [-2, -4, 7, -7, 6, 2][i],
        lean: [-0.4, -0.8, 1.8, 1.8, 2, 0.4][i],
        twist: [0, 0, -0.5, 0.5, 0, 0][i],
        bob: [-0.8, -1.6, -1.6, -1.6, -2.4, -0.4][i],
        wind: [0.2, 0.2, 1, 1, 0.8, 0.25][i],
        expression: i < 2 ? 'fierce' : i < 5 ? 'shout' : 'smile',
      };
    },
  },
  // 2 frames low and back, then the point goes ahead and the body follows it
  thrust: {
    count: 6,
    frameRate: 12,
    pose: (i) => ({
      right: {
        hand: [
          [11, 24, -4],
          [11, 25, -7],
          [4, 28, 16],
          [4, 28, 16],
          [7, 26, 12],
          [10, 22, 5],
        ][i],
        aim: [0.3, 0.15, 0, 0, -0.2, 0.3][i],
        rise: [-0.1, 0, 0.05, 0.05, -0.1, -0.4][i],
      },
      left: {
        hand: [
          [-7, 26, 9],
          [-6, 27, 11],
          [-12, 27, -7],
          [-12, 27, -8],
          [-12, 24, -4],
          [-11, 22, 1],
        ][i],
        aim: [-0.5, -0.4, -2.4, -2.5, -1.8, -0.5][i],
        rise: [0, 0.1, 0.2, 0.2, 0, -0.5][i],
      },
      stride: [-3, -5, 10, 11, 7, 2][i],
      twist: [0.4, 0.6, -0.4, -0.45, -0.2, 0][i],
      lean: [0, -0.4, 3, 3.1, 1.8, 0.4][i],
      bob: [-2, -3, -3, -3, -1.6, -0.4][i],
      wind: [0.2, 0.2, 1.4, 1.3, 0.7, 0.25][i],
      expression: i < 2 ? 'fierce' : i < 4 ? 'shout' : 'fierce',
    }),
  },
  // 2 frames of drawing back, then right fist, left fist, a high kick and a turning one
  fists: {
    count: 7,
    frameRate: 12,
    pose: (i) => ({
      right: {
        hand: [
          [8, 27, 5],
          [10, 27, -4],
          [2.5, 31, 16],
          [8, 28, 3],
          [10, 27, -5],
          [13, 28, -3],
          [8, 25, 6],
        ][i],
      },
      left: {
        hand: [
          [-6, 29, 8],
          [-5, 30, 11],
          [-9, 28, 1],
          [-2.5, 31, 16],
          [-9, 30, 7],
          [-13, 29, 3],
          [-8, 26, 7],
        ][i],
      },
      stride: [-3, -4.5, 6, -6, -1, 1, 2][i],
      feet: [[], [], [], [], [[1.5, 29, 15.5], undefined], [undefined, [-15.5, 21, 7]], []][i],
      twist: [0.25, 0.5, -0.5, 0.5, 0.2, -0.5, 0.1][i],
      lean: [0, -0.4, 2, 2, -2.2, -0.8, 0.3][i],
      bob: [-1.6, -2.4, -1.8, -1.8, 0.4, -0.6, -1][i],
      wind: [0.2, 0.2, 1, 1, 1.2, 1.4, 0.3][i],
      expression: i < 2 ? 'fierce' : i < 6 ? 'shout' : 'fierce',
    }),
  },
  // Low and long over the ground
  dash: {
    count: 3,
    frameRate: 12,
    pose: (i) => ({
      right: { hand: [12, [21, 23, 22][i], [-4, -8, -4][i]], aim: 2.5, rise: [0.1, 0.25, 0][i] },
      left: { hand: [-8, [24, 25, 24][i], [7, 9, 5][i]], aim: -2.5, rise: 0.1 },
      stride: [7, 10, 6][i],
      lift: [[1, 2, 0][i], [2, 4, 1][i]],
      bob: [-2.6, -3.2, -1.8][i],
      lean: [2.6, 3.2, 1.8][i],
      wind: [1, 1.5, 1.1][i],
      expression: 'fierce',
    }),
  },
  hurt: {
    count: 1,
    frameRate: null,
    pose: () => ({
      right: { hand: [13, 27, -3], aim: 1, rise: 0.4 },
      left: { hand: [-13, 27, -3] },
      stride: -3,
      lean: -1.8,
      bob: -1,
      wind: 0.1,
      expression: 'hurt',
    }),
  },
  // Sinks to the knees
  defeated: {
    count: 4,
    frameRate: 7,
    pose: (i) => ({
      right: { hand: [11.5, mix(21, 9, i / 3), 5], aim: 0.9, rise: -0.2 },
      left: { hand: [-10.5, mix(21, 9, i / 3), 6] },
      bob: -i * 3.2,
      lean: i * 0.9,
      tip: i * 0.12,
      stride: i * 0.8,
      wind: 0.05,
      expression: i === 0 ? 'hurt' : 'faint',
    }),
  },
  // For people of the town: waves and talks
  talk: {
    count: 8,
    frameRate: 8,
    pose: (i) => {
      const w = Math.sin((i / 8) * TAU);
      return {
        right: { hand: [20 + w * 1.8, 42 + Math.abs(w), 3.5], aim: 0.4, rise: -0.5 },
        left: { hand: [-10.6, 25, 4] },
        bob: Math.abs(w) * 0.8 - 0.4,
        sway: w * 0.4,
        expression: i % 4 < 2 ? 'talk' : i > 5 ? 'happy' : 'smile',
      };
    },
  },
};
