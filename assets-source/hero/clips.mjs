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
