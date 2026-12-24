// How the heroes move. Attacks are written in milliseconds and must fit the timing in
// packages/content (classes and skills): ms = [startup, active, recovery].
// frames = pictures in each of these parts.

const SHOUT = 'shout';

/** A cycle: near and far foot half a round apart. p goes from 0 to 1. */
function runPose(p, carry) {
  const foot = (at) => {
    const q = ((at % 1) + 1) % 1;
    if (q < 0.42) {
      const t = q / 0.42;
      return [15 - 30 * t, -3, -14 + 34 * t];
    }
    const t = (q - 0.42) / 0.58;
    return [-15 + 30 * t, -3 - 12 * Math.sin(Math.PI * t) ** 0.8, 62 * (1 - t) - 14];
  };
  const wave = Math.sin(p * Math.PI * 2);
  const lift = Math.abs(Math.sin(p * Math.PI * 2 + 0.7));
  return {
    hip: [0, -26.5 - 2.6 * lift],
    lean: 19,
    head: -9,
    nearFoot: foot(p),
    farFoot: foot(p + 0.5),
    wind: [-3.4, -0.7 + 0.5 * wave],
    ...carry(wave),
  };
}

function idleClip(stance, carry = {}) {
  const [x, y] = stance.hip;
  return {
    frames: 16,
    loop: true,
    // Two breaths, and a happy moment with closed eyes
    expression: (frame) => (frame >= 10 && frame <= 13 ? 'closed' : 'calm'),
    keys: [
      [0, stance],
      [0.25, { hip: [x, y + 1.3], lean: stance.lean + 1, wind: [-0.35, 0], ...carry }],
      [0.5, stance],
      [0.75, { hip: [x, y + 1.3], lean: stance.lean + 1, wind: [-0.35, 0], ...carry }],
      [1, stance],
    ],
  };
}

/** Poses that work the same way for everyone. arms: what the arms do in each of them. */
function commonClips(stance, arms) {
  const still = (changes) => ({ frames: 1, keys: [[0, { ...stance, ...changes }]] });
  return {
    idle: idleClip(stance, arms.breathe),
    run: {
      frames: 10,
      loop: true,
      expression: 'calm',
      pose: (p) => runPose(p, arms.run),
      base: stance,
    },
    jump: still({
      hip: [1, -29],
      lean: 12,
      nearFoot: [-7, -4, 40],
      farFoot: [8, -14, 10],
      rise: 2,
      wind: [-1.4, 2.4],
      ...arms.jump,
    }),
    apex: still({
      hip: [0, -29],
      lean: 6,
      nearFoot: [-7, -8, 35],
      farFoot: [7, -11, 12],
      rise: 2,
      wind: [-1, 0.2],
      ...arms.jump,
    }),
    fall: still({
      hip: [0, -29],
      lean: 2,
      nearFoot: [-8, -9, 25],
      farFoot: [6, -5, 20],
      rise: 2,
      wind: [-1, -3.4],
      ...arms.fall,
    }),
    land: still({
      hip: [0, -21],
      lean: 22,
      nearFoot: [-10, -3, 0],
      farFoot: [9, -3, 0],
      wind: [0, -2],
      ...arms.land,
    }),
    'air-jump': {
      frames: 6,
      flips: [1, 2],
      keys: [
        [
          0,
          {
            ...stance,
            hip: [0, -26],
            lean: 20,
            nearFoot: [-3, -10, 20],
            farFoot: [6, -14, 10],
            rise: 2,
            wind: [0, 1],
            ...arms.tuck,
          },
        ],
        [0.5, { hip: [0, -27], nearFoot: [-2, -14, 20], farFoot: [6, -16, 10], wind: [2.4, -1] }],
        [
          0.75,
          {
            hip: [1, -29],
            lean: 4,
            nearFoot: [-7, -4, 45],
            farFoot: [7, -12, 20],
            wind: [-1.5, 2.6],
            ...arms.jump,
          },
        ],
        [1, { lean: 8 }],
      ],
    },
    hurt: {
      frames: 2,
      expression: 'hurt',
      keys: [
        [
          0,
          {
            ...stance,
            hip: [-4, -27],
            lean: -22,
            head: -14,
            nearFoot: [-8, -3, 0],
            farFoot: [9, -6, -20],
            wind: [2.6, 0],
            ...arms.hurt,
          },
        ],
        [1, { hip: [-3, -26], lean: -12, head: -6 }],
      ],
    },
    defeated: {
      frames: 6,
      expression: 'faint',
      keys: [
        [0, { ...stance, hip: [-3, -26], lean: -16, head: -14, wind: [1.6, 0], ...arms.hurt }],
        [
          0.35,
          { hip: [-3, -17], lean: 12, head: 16, nearFoot: [-12, -3, 45], farFoot: [8, -3, 0] },
        ],
        [
          0.7,
          {
            hip: [-4, -13],
            lean: 34,
            head: 26,
            nearFoot: [-17, -3, 70],
            farFoot: [9, -3, 0],
            ...arms.kneel,
          },
          'in',
        ],
        [1, { hip: [-4, -12], lean: 40, head: 30 }],
      ],
    },
  };
}

const vanguard = {
  hip: [-1, -28],
  lean: 8,
  near: [118, 0.72, 1],
  far: [30, 0.72, 1],
  nearFoot: [-9, -3, 0],
  farFoot: [8, -3, 0],
  weapon: 35,
  other: 6,
};
const RAISED = { near: [-88, 1, 1], weapon: -92, far: [58, 0.62, 1], other: 12, lean: -4 };

const arcanist = {
  hip: [-1, -29],
  lean: 3,
  near: [34, 0.95, 1],
  far: [18, 0.95, 1],
  nearFoot: [-6, -3, 0],
  farFoot: [6, -3, 0],
  weapon: -60,
  other: -8,
};
const dancer = {
  hip: [-1, -28],
  lean: 7,
  near: [112, 0.72, 1],
  far: [44, 0.78, 1],
  nearFoot: [-8, -3, 0],
  farFoot: [8, -3, 0],
  weapon: 152,
  other: -24,
};
const ranger = {
  hip: [-1, -28.6],
  lean: 5,
  near: [100, 0.75, 1],
  far: [52, 0.78, 1],
  nearFoot: [-7, -3, 0],
  farFoot: [7, -3, 0],
  other: 18,
  pull: 0,
};
const AIM = {
  hip: [-2, -27.4],
  lean: 0,
  near: [174, 0.5, -1],
  far: [0, 0.99, 1],
  nearFoot: [-11, -3, 0],
  farFoot: [10, -3, 0],
  other: 0,
  pull: 1,
};
const LOOSE = { near: [196, 0.9, -1], pull: 0, lean: -5 };
const priest = {
  hip: [0, -29.4],
  lean: 2,
  near: [34, 0.95, 1],
  far: [92, 0.72, 1],
  nearFoot: [-4, -3, 0],
  farFoot: [5, -3, 0],
  weapon: -60,
  other: 0,
};

export const CLIPS = {
  vanguard: {
    ...commonClips(vanguard, {
      breathe: { near: [119, 0.75, 1], far: [32, 0.74, 1], weapon: 37 },
      run: (wave) => ({
        near: [128 + 18 * wave, 0.8, 1],
        weapon: 168 + 8 * wave,
        far: [42 - 16 * wave, 0.66, 1],
        other: 12,
      }),
      jump: { near: [-60, 0.85, 1], weapon: -40, far: [40, 0.7, 1] },
      fall: { near: [-120, 0.8, 1], weapon: -60, far: [0, 0.8, 1] },
      land: { near: [110, 0.9, 1], weapon: 20, far: [30, 0.7, 1] },
      tuck: { near: [60, 0.6, 1], weapon: 60, far: [50, 0.5, 1] },
      hurt: { near: [150, 0.8, 1], weapon: 100, far: [-30, 0.8, 1] },
      kneel: { near: [60, 0.9, 1], weapon: 88, far: [70, 0.8, 1], other: 20 },
    }),
    'slash-1': {
      frames: [2, 3, 3],
      ms: [80, 80, 190],
      keys: [
        [0, { ...vanguard, near: [-70, 0.7, 1], weapon: -90 }],
        [70, { near: [-125, 0.85, 1], weapon: -155, lean: -5, hip: [-3, -28], wind: [0.6, 0] }],
        [
          115,
          {
            near: [-25, 1, 1],
            weapon: -25,
            lean: 12,
            hip: [2, -27],
            farFoot: [13, -3, 0],
            nearFoot: [-11, -3, 12],
            wind: [-3, 0],
          },
          'in',
        ],
        [160, { near: [48, 0.96, 1], weapon: 62, lean: 18 }, 'out'],
        [250, { near: [62, 0.92, 1], weapon: 78 }],
        [350, { ...vanguard, near: [95, 0.8, 1], weapon: 70 }],
      ],
    },
    'slash-2': {
      frames: [2, 3, 3],
      ms: [80, 80, 210],
      keys: [
        [0, { ...vanguard, near: [90, 0.9, 1], weapon: 110, lean: 14 }],
        [70, { near: [145, 0.92, 1], weapon: 185, lean: 16, hip: [0, -26] }],
        [
          115,
          {
            near: [30, 1, 1],
            weapon: 20,
            lean: 10,
            hip: [3, -27],
            farFoot: [14, -3, 0],
            nearFoot: [-11, -3, 14],
            wind: [-3, 0.6],
          },
          'in',
        ],
        [160, { near: [-42, 1, 1], weapon: -58, lean: -3, wind: [-2, 1.4] }, 'out'],
        [265, { near: [-66, 0.95, 1], weapon: -88 }],
        [370, { ...vanguard, near: [-20, 0.8, 1], weapon: -40 }],
      ],
    },
    'slash-3': {
      frames: [3, 3, 4],
      ms: [140, 100, 300],
      expression: SHOUT,
      keys: [
        [0, { ...vanguard, near: [-60, 0.9, 1], weapon: -80 }],
        [
          115,
          {
            near: [-116, 1, 1],
            weapon: -172,
            lean: -14,
            hip: [-3, -29],
            far: [-20, 0.75, 1],
            rise: 9,
            nearFoot: [-9, -8, 30],
            farFoot: [9, -10, 0],
            wind: [0, -1.5],
          },
        ],
        [
          175,
          {
            near: [-20, 1, 1],
            weapon: -8,
            lean: 20,
            hip: [5, -25],
            rise: 0,
            farFoot: [18, -3, 0],
            nearFoot: [-14, -4, 34],
            wind: [-3, -2],
          },
          'in',
        ],
        [230, { near: [52, 1, 1], weapon: 66, lean: 30, hip: [6, -22], far: [120, 0.6, 1] }, 'out'],
        [400, { near: [56, 1, 1], weapon: 70, wind: [-0.5, -0.5] }],
        [540, vanguard],
      ],
    },
    cleave: {
      frames: [4, 9, 3],
      ms: [360, 600, 300],
      flips: [5, 8],
      expression: SHOUT,
      keys: [
        [0, vanguard],
        [150, { ...RAISED, wind: [0, -2.4] }],
        [320, { ...RAISED, hip: [-1, -26], wind: [0, -3] }],
        [
          390,
          {
            near: [10, 1, 1],
            weapon: 4,
            lean: 16,
            hip: [0, -25],
            far: [170, 0.7, 1],
            nearFoot: [-12, -3, 0],
            farFoot: [12, -3, 0],
            wind: [-4, -1.4],
          },
          'in',
        ],
        [660, { near: [-6, 1, 1], weapon: -8, wind: [-5, -1.6] }],
        [
          780,
          {
            near: [-112, 1, 1],
            weapon: -165,
            lean: -14,
            hip: [0, -29],
            rise: 22,
            nearFoot: [-6, -8, 40],
            farFoot: [8, -12, 10],
            wind: [0, 1],
          },
        ],
        [
          845,
          {
            near: [50, 1, 1],
            weapon: 68,
            lean: 32,
            hip: [7, -21],
            rise: 0,
            farFoot: [19, -3, 0],
            nearFoot: [-14, -4, 38],
            wind: [-2, -4],
          },
          'in',
        ],
        [1080, { wind: [-0.6, -0.6] }],
        [1260, vanguard],
      ],
    },
    // Calls the storm into the raised sword, leaps, and brings it down
    stormfall: {
      frames: [10, 9, 5],
      ms: [1000, 720, 520],
      expression: SHOUT,
      keys: [
        [0, vanguard],
        [120, { near: [150, 0.9, 1], weapon: 160, lean: 16, hip: [-1, -25], wind: [-1, -1] }],
        [
          300,
          {
            ...RAISED,
            hip: [0, -28.6],
            nearFoot: [-10, -3, 0],
            farFoot: [9, -3, 0],
            wind: [0.6, -3.4],
          },
          'out',
        ],
        [560, { hip: [0, -28], wind: [-0.8, -4] }],
        [760, { hip: [0, -28.8], wind: [0.8, -4.6] }],
        [1000, { hip: [0, -27.6], wind: [-0.8, -5] }],
        [1080, { hip: [0, -21], lean: 14, near: [140, 0.9, 1], weapon: 170, wind: [0, -1] }],
        [
          1330,
          {
            hip: [0, -28],
            lean: -12,
            near: [-112, 1, 1],
            weapon: -150,
            far: [-24, 0.8, 1],
            rise: 46,
            nearFoot: [-6, -9, 45],
            farFoot: [8, -14, 10],
            wind: [-0.5, 3],
          },
          'out',
        ],
        [1520, { rise: 50, near: [-118, 1, 1], weapon: -172 }],
        [
          1590,
          {
            near: [52, 1, 1],
            weapon: 72,
            lean: 34,
            hip: [8, -19],
            rise: 0,
            far: [150, 0.7, 1],
            farFoot: [20, -3, 0],
            nearFoot: [-14, -4, 42],
            wind: [-1, -6],
          },
          'in',
        ],
        [1960, { wind: [-0.6, -1.6] }],
        [2240, vanguard],
      ],
    },
  },

  arcanist: {
    ...commonClips(arcanist, {
      breathe: { near: [35, 0.97, 1], far: [20, 0.96, 1] },
      run: (wave) => ({
        near: [70 + 10 * wave, 0.74, 1],
        weapon: -128 + 5 * wave,
        far: [64 - 22 * wave, 0.66, 1],
        other: 10,
      }),
      jump: { near: [-10, 0.8, 1], weapon: -70, far: [10, 0.8, 1] },
      fall: { near: [-40, 0.8, 1], weapon: -100, far: [-30, 0.8, 1] },
      land: { near: [60, 0.8, 1], weapon: -80, far: [30, 0.7, 1] },
      tuck: { near: [40, 0.6, 1], weapon: -40, far: [40, 0.5, 1] },
      hurt: { near: [10, 0.8, 1], weapon: -110, far: [-20, 0.8, 1] },
      kneel: { near: [30, 0.9, 1], weapon: -88, far: [80, 0.8, 1], other: 20 },
    }),
    'bolt-1': {
      frames: [2, 2, 3],
      ms: [110, 80, 200],
      keys: [
        [0, arcanist],
        [90, { near: [120, 0.7, 1], weapon: -140, lean: -5, hip: [-3, -29] }],
        [
          130,
          {
            near: [0, 1, 1],
            weapon: -12,
            lean: 13,
            hip: [2, -28],
            farFoot: [11, -3, 0],
            nearFoot: [-9, -3, 10],
            wind: [-2.4, -0.6],
          },
          'in',
        ],
        [240, { near: [4, 0.98, 1], weapon: -8 }],
        [390, { ...arcanist, near: [30, 0.8, 1], weapon: -60 }],
      ],
    },
    'bolt-2': {
      frames: [2, 2, 3],
      ms: [110, 80, 210],
      keys: [
        [0, { ...arcanist, near: [60, 0.8, 1], weapon: -40 }],
        [90, { near: [140, 0.8, 1], weapon: 60, lean: 12, hip: [-1, -27] }],
        [
          130,
          {
            near: [-22, 1, 1],
            weapon: -34,
            lean: 2,
            hip: [2, -28.4],
            farFoot: [11, -3, 0],
            nearFoot: [-9, -3, 12],
            wind: [-2, 1.4],
          },
          'in',
        ],
        [250, { near: [-30, 0.98, 1], weapon: -44 }],
        [400, { ...arcanist, near: [0, 0.8, 1], weapon: -70 }],
      ],
    },
    'bolt-3': {
      frames: [3, 3, 4],
      ms: [200, 100, 320],
      expression: SHOUT,
      keys: [
        [0, { ...arcanist, near: [-40, 0.9, 1], weapon: -80 }],
        [
          180,
          {
            near: [-96, 1, 1],
            weapon: -120,
            lean: -10,
            hip: [-2, -29],
            rise: 5,
            far: [-20, 0.8, 1],
            wind: [0, -2.6],
          },
        ],
        [
          225,
          {
            near: [14, 1, 1],
            weapon: 6,
            lean: 20,
            hip: [4, -26],
            rise: 0,
            farFoot: [15, -3, 0],
            nearFoot: [-12, -4, 28],
            wind: [-3, -1.5],
          },
          'in',
        ],
        [430, { near: [18, 1, 1], weapon: 10, wind: [-0.8, -0.4] }],
        [620, arcanist],
      ],
    },
    // Plants the staff, and ice grows out of the ground
    'frost-ring': {
      frames: [4, 6, 3],
      ms: [340, 640, 300],
      expression: SHOUT,
      keys: [
        [0, arcanist],
        [
          240,
          {
            near: [-60, 0.96, 1],
            weapon: -96,
            lean: -8,
            hip: [0, -29.6],
            rise: 6,
            far: [-24, 0.8, 1],
            wind: [0, -3],
          },
        ],
        [
          345,
          {
            near: [58, 0.9, 1],
            weapon: -88,
            lean: 16,
            hip: [1, -25],
            rise: 0,
            far: [-10, 0.95, 1],
            nearFoot: [-10, -3, 0],
            farFoot: [10, -3, 0],
            wind: [-0.4, -4],
          },
          'in',
        ],
        [900, { wind: [0.6, -3], hip: [1, -25.6] }],
        [1280, arcanist],
      ],
    },
    // Floats, draws the great circle, and pulls a star out of the sky
    'falling-star': {
      frames: [11, 8, 4],
      ms: [1100, 760, 480],
      expression: SHOUT,
      keys: [
        [0, arcanist],
        [160, { near: [70, 0.8, 1], weapon: -80, lean: 14, hip: [0, -25], wind: [0, -1.5] }],
        [
          420,
          {
            near: [-80, 1, 1],
            weapon: -88,
            lean: -8,
            head: -10,
            hip: [0, -30],
            rise: 14,
            far: [-40, 0.9, 1],
            other: -20,
            nearFoot: [-5, -6, 50],
            farFoot: [3, -9, 45],
            wind: [0.8, -4],
          },
          'both',
        ],
        [700, { rise: 17, wind: [-0.8, -4.6] }],
        [940, { rise: 15, near: [-96, 1, 1], weapon: -110, wind: [0.8, -5] }],
        [
          1110,
          {
            near: [24, 1, 1],
            weapon: 18,
            lean: 18,
            head: 0,
            rise: 12,
            far: [150, 0.8, 1],
            wind: [-3, -3],
          },
          'in',
        ],
        [1500, { rise: 9, wind: [-3.4, -2] }],
        [1860, { rise: 5, wind: [-2, -1.4] }],
        [2340, arcanist],
      ],
    },
  },

  'blade-dancer': {
    ...commonClips(dancer, {
      breathe: { near: [114, 0.74, 1], far: [46, 0.8, 1], weapon: 150 },
      run: (wave) => ({
        near: [150 + 12 * wave, 0.95, 1],
        weapon: 172 + 6 * wave,
        far: [158 - 12 * wave, 0.85, 1],
        other: 178 - 6 * wave,
        lean: 27,
        head: -16,
      }),
      jump: { near: [150, 0.9, 1], weapon: 165, far: [-20, 0.9, 1], other: -30 },
      fall: { near: [-150, 0.9, 1], weapon: -130, far: [-20, 0.9, 1], other: -50 },
      land: { near: [140, 0.9, 1], weapon: 170, far: [40, 0.8, 1], other: 10 },
      tuck: { near: [80, 0.6, 1], weapon: 140, far: [60, 0.6, 1], other: -40 },
      hurt: { near: [170, 0.8, 1], weapon: 120, far: [-30, 0.8, 1], other: -70 },
      kneel: { near: [80, 0.9, 1], weapon: 150, far: [80, 0.8, 1], other: 40 },
    }),
    'fang-1': {
      frames: [2, 2, 3],
      ms: [55, 70, 150],
      keys: [
        [0, { ...dancer, near: [-150, 0.8, 1], weapon: -170 }],
        [50, { near: [-130, 0.95, 1], weapon: -160, lean: -2 }],
        [
          90,
          {
            near: [10, 1, 1],
            weapon: 6,
            lean: 20,
            hip: [4, -26],
            farFoot: [15, -3, 0],
            nearFoot: [-13, -4, 30],
            far: [160, 0.8, 1],
            other: 175,
            wind: [-3.6, -0.6],
          },
          'in',
        ],
        [130, { near: [44, 1, 1], weapon: 56 }, 'out'],
        [275, { ...dancer, near: [80, 0.8, 1], weapon: 100 }],
      ],
    },
    'fang-2': {
      frames: [2, 2, 3],
      ms: [55, 70, 160],
      keys: [
        [0, { ...dancer, far: [150, 0.8, 1], other: 170, near: [90, 0.8, 1], weapon: 120 }],
        [50, { far: [140, 0.95, 1], other: 190, lean: 14, hip: [0, -26] }],
        [
          90,
          {
            far: [0, 1, 1],
            other: -4,
            lean: 10,
            hip: [5, -27],
            farFoot: [16, -3, 0],
            nearFoot: [-12, -4, 32],
            near: [170, 0.95, 1],
            weapon: 190,
            wind: [-3.6, 0.8],
          },
          'in',
        ],
        [130, { far: [-46, 1, 1], other: -62, lean: 0 }, 'out'],
        [285, { ...dancer, far: [0, 0.8, 1], other: -40 }],
      ],
    },
    'fang-3': {
      frames: [3, 3, 4],
      ms: [110, 90, 250],
      flips: [3],
      expression: SHOUT,
      keys: [
        [0, { ...dancer, near: [-120, 0.9, 1], weapon: -150, far: [-120, 0.9, 1], other: -150 }],
        [
          100,
          {
            near: [-140, 1, 1],
            weapon: -175,
            far: [-150, 0.9, 1],
            other: -165,
            lean: -10,
            rise: 10,
            nearFoot: [-6, -9, 40],
            farFoot: [8, -12, 10],
            wind: [0, 1],
          },
        ],
        [
          140,
          {
            near: [-10, 1, 1],
            weapon: -10,
            far: [-20, 1, 1],
            other: -24,
            lean: 16,
            rise: 7,
            wind: [-5, 0],
          },
          'in',
        ],
        [
          200,
          {
            near: [40, 1, 1],
            weapon: 48,
            far: [20, 1, 1],
            other: 26,
            lean: 26,
            hip: [6, -22],
            rise: 0,
            farFoot: [18, -3, 0],
            nearFoot: [-15, -4, 38],
            wind: [-3, -2],
          },
          'out',
        ],
        [320, { wind: [-1, -0.5] }],
        [450, dancer],
      ],
    },
    // One step, and she stands behind the enemy
    'twin-fang': {
      frames: [3, 5, 3],
      ms: [220, 380, 240],
      keys: [
        [0, dancer],
        [
          180,
          {
            near: [160, 1, 1],
            weapon: 172,
            far: [150, 0.9, 1],
            other: 178,
            lean: 34,
            head: -20,
            hip: [-3, -21],
            nearFoot: [-16, -4, 30],
            farFoot: [10, -3, 0],
            wind: [-0.6, -0.4],
          },
        ],
        [
          240,
          {
            near: [6, 1, 1],
            weapon: 0,
            far: [-6, 1, 1],
            other: -8,
            lean: 36,
            hip: [8, -22],
            nearFoot: [-20, -7, 60],
            farFoot: [18, -3, 0],
            wind: [-7, -0.8],
          },
          'in',
        ],
        [440, { near: [30, 1, 1], weapon: 30, far: [-30, 1, 1], other: -36, wind: [-7, 0] }],
        [
          600,
          {
            near: [150, 0.95, 1],
            weapon: 165,
            far: [30, 0.9, 1],
            other: 20,
            lean: 20,
            wind: [-2, 0],
          },
        ],
        [840, dancer],
      ],
    },
    // Closes her eyes, vanishes into petals, and returns when every cut opens at once
    'petal-waltz': {
      frames: [9, 10, 5],
      ms: [900, 1180, 480],
      flips: [10, 11, 14, 15],
      expression: 'closed',
      keys: [
        [0, dancer],
        [
          260,
          {
            near: [30, 0.62, 1],
            weapon: -64,
            far: [40, 0.6, 1],
            other: -112,
            lean: 4,
            head: 8,
            hip: [0, -28.4],
            nearFoot: [-5, -3, 0],
            farFoot: [5, -3, 0],
            wind: [0, -2.4],
          },
        ],
        [600, { rise: 5, nearFoot: [-4, -5, 45], farFoot: [4, -7, 45], wind: [1.6, -4] }],
        [880, { rise: 8, wind: [-1.6, -5] }],
        [
          930,
          {
            near: [180, 1, 1],
            weapon: 180,
            far: [0, 1, 1],
            other: 0,
            lean: 6,
            rise: 12,
            wind: [-6, 0],
          },
          'out',
        ],
        [1180, { near: [150, 1, 1], weapon: 160, far: [-30, 1, 1], other: -34, wind: [6, 0] }],
        [
          1500,
          { near: [200, 1, 1], weapon: 200, far: [20, 1, 1], other: 16, rise: 10, wind: [-6, 1] },
        ],
        [
          1700,
          {
            near: [96, 0.7, 1],
            weapon: 168,
            far: [52, 0.6, 1],
            other: 150,
            lean: 12,
            head: 10,
            hip: [0, -26],
            rise: 0,
            nearFoot: [-12, -3, 10],
            farFoot: [10, -3, 0],
            wind: [-1, -1],
          },
        ],
        [2200, { wind: [-1.4, -2.6] }],
        [2560, dancer],
      ],
    },
  },

  ranger: {
    ...commonClips(ranger, {
      breathe: { near: [101, 0.77, 1], far: [54, 0.8, 1] },
      run: (wave) => ({
        near: [100 + 34 * wave, 0.72, 1],
        far: [70 - 10 * wave, 0.7, 1],
        other: 62,
      }),
      jump: { near: [130, 0.7, 1], far: [10, 0.85, 1], other: 24 },
      fall: { near: [-150, 0.7, 1], far: [-10, 0.85, 1], other: 10 },
      land: { near: [110, 0.8, 1], far: [50, 0.8, 1], other: 40 },
      tuck: { near: [70, 0.6, 1], far: [50, 0.6, 1], other: 60 },
      hurt: { near: [160, 0.8, 1], far: [-20, 0.8, 1], other: -20 },
      kneel: { near: [70, 0.9, 1], far: [70, 0.8, 1], other: 60 },
    }),
    'shot-1': {
      frames: [3, 2, 3],
      ms: [120, 70, 180],
      keys: [
        [0, { ...ranger, ...AIM, near: [20, 0.9, 1], pull: 0 }],
        [100, AIM],
        [125, { ...LOOSE, wind: [-2, 0] }, 'out'],
        [250, { near: [170, 0.8, -1], lean: -2 }],
        [370, { ...ranger, far: [20, 0.9, 1], other: 6 }],
      ],
    },
    'shot-2': {
      frames: [3, 2, 3],
      ms: [120, 70, 190],
      keys: [
        [0, { ...ranger, ...AIM, near: [20, 0.9, 1], pull: 0, hip: [0, -24] }],
        [100, { ...AIM, hip: [1, -21], lean: 6, nearFoot: [-14, -3, 40], farFoot: [13, -3, 0] }],
        [125, { ...LOOSE, lean: 2, wind: [-2, 0] }, 'out'],
        [260, { near: [170, 0.8, -1] }],
        [380, { ...ranger, far: [20, 0.9, 1], other: 6 }],
      ],
    },
    'shot-3': {
      frames: [4, 2, 4],
      ms: [210, 80, 290],
      expression: SHOUT,
      keys: [
        [0, { ...ranger, ...AIM, near: [20, 0.9, 1], pull: 0 }],
        [
          190,
          {
            ...AIM,
            lean: -8,
            rise: 12,
            nearFoot: [-8, -9, 45],
            farFoot: [9, -13, 10],
            far: [8, 0.99, 1],
            other: 8,
            wind: [-1, -1],
          },
        ],
        [220, { ...LOOSE, lean: -14, wind: [-3, 0.6] }, 'out'],
        [360, { rise: 9, near: [170, 0.8, -1] }],
        [
          460,
          { rise: 0, hip: [0, -24], nearFoot: [-10, -3, 0], farFoot: [10, -3, 0], wind: [0, -2] },
          'in',
        ],
        [580, ranger],
      ],
    },
    // Draws until the arrow shines
    'piercing-arrow': {
      frames: [6, 3, 4],
      ms: [480, 180, 320],
      expression: SHOUT,
      keys: [
        [0, { ...ranger, ...AIM, near: [20, 0.9, 1], pull: 0 }],
        [
          180,
          {
            ...AIM,
            hip: [-3, -25],
            nearFoot: [-15, -3, 0],
            farFoot: [12, -3, 0],
            wind: [-1, -1.6],
          },
        ],
        [460, { near: [178, 0.62, -1], lean: -4, wind: [-1.6, -2.4] }],
        [490, { ...LOOSE, lean: -14, hip: [-7, -26], wind: [5, -0.6] }, 'out'],
        [660, { hip: [-6, -26], wind: [2, -0.4] }],
        [980, ranger],
      ],
    },
    // Shoots into the sky and calls the spirit falcon
    'spirit-falcon': {
      frames: [9, 8, 5],
      ms: [900, 1200, 480],
      expression: SHOUT,
      keys: [
        [0, { ...ranger, near: [40, 0.8, 1] }],
        [
          200,
          {
            ...AIM,
            near: [120, 0.4, -1],
            far: [-62, 0.99, 1],
            other: -62,
            pull: 0.2,
            lean: -8,
            head: -14,
            wind: [0, -2],
          },
        ],
        [620, { near: [116, 0.62, -1], pull: 1, lean: -13, wind: [0.8, -3.6] }],
        [880, { near: [117, 0.64, -1], wind: [-0.8, -4.2] }],
        [915, { near: [128, 0.95, -1], pull: 0, lean: -18, wind: [0, 4] }, 'out'],
        [
          1300,
          { near: [150, 0.8, 1], far: [-50, 0.95, 1], other: -40, lean: -6, wind: [0.6, -1.4] },
        ],
        [1620, { near: [150, 0.9, 1], wind: [-0.6, -1.4] }],
        [
          1760,
          {
            near: [-10, 1, 1],
            far: [120, 0.7, 1],
            other: 70,
            lean: 20,
            head: 0,
            hip: [3, -26],
            farFoot: [15, -3, 0],
            nearFoot: [-12, -4, 25],
            wind: [-3, -1],
          },
          'in',
        ],
        [2220, { wind: [-2, -2] }],
        [2580, ranger],
      ],
    },
  },

  'bloom-priest': {
    ...commonClips(priest, {
      breathe: { near: [35, 0.97, 1], far: [93, 0.74, 1] },
      run: (wave) => ({
        near: [64 + 10 * wave, 0.74, 1],
        weapon: -126 + 5 * wave,
        far: [96 - 26 * wave, 0.7, 1],
        lean: 14,
      }),
      jump: { near: [-10, 0.8, 1], weapon: -70, far: [160, 0.8, 1] },
      fall: { near: [-40, 0.8, 1], weapon: -100, far: [-160, 0.8, 1] },
      land: { near: [60, 0.8, 1], weapon: -80, far: [120, 0.7, 1] },
      tuck: { near: [40, 0.6, 1], weapon: -40, far: [70, 0.5, 1] },
      hurt: { near: [10, 0.8, 1], weapon: -110, far: [-20, 0.8, 1] },
      kneel: { near: [30, 0.9, 1], weapon: -88, far: [80, 0.8, 1] },
    }),
    'spark-1': {
      frames: [2, 2, 3],
      ms: [100, 80, 190],
      keys: [
        [0, priest],
        [80, { near: [-70, 0.8, 1], weapon: -140, lean: -4, hip: [-2, -29] }],
        [
          125,
          {
            near: [6, 1, 1],
            weapon: 0,
            lean: 12,
            hip: [2, -28],
            farFoot: [10, -3, 0],
            nearFoot: [-8, -3, 12],
            far: [170, 0.8, 1],
            wind: [-2.4, -0.4],
          },
          'in',
        ],
        [230, { near: [24, 0.98, 1], weapon: 16 }],
        [370, { ...priest, near: [40, 0.8, 1], weapon: -50 }],
      ],
    },
    'spark-2': {
      frames: [2, 2, 3],
      ms: [100, 80, 200],
      keys: [
        [0, { ...priest, near: [70, 0.8, 1], weapon: -20 }],
        [80, { near: [120, 0.86, 1], weapon: 60, lean: 10, hip: [0, -27] }],
        [
          125,
          {
            near: [-16, 1, 1],
            weapon: -30,
            lean: 2,
            hip: [2, -28.4],
            farFoot: [10, -3, 0],
            nearFoot: [-8, -3, 12],
            far: [150, 0.8, 1],
            wind: [-2, 1.4],
          },
          'in',
        ],
        [240, { near: [-34, 0.98, 1], weapon: -50 }],
        [380, { ...priest, near: [10, 0.8, 1], weapon: -74 }],
      ],
    },
    'spark-3': {
      frames: [3, 3, 4],
      ms: [180, 100, 300],
      flips: [2],
      expression: SHOUT,
      keys: [
        [0, { ...priest, near: [-40, 0.9, 1], weapon: -80 }],
        [
          160,
          {
            near: [-100, 1, 1],
            weapon: -130,
            lean: -8,
            hip: [-1, -29.6],
            rise: 7,
            nearFoot: [-5, -6, 40],
            farFoot: [5, -9, 20],
            wind: [2, -1],
          },
        ],
        [
          205,
          {
            near: [18, 1, 1],
            weapon: 10,
            lean: 18,
            hip: [4, -26],
            rise: 0,
            farFoot: [14, -3, 0],
            nearFoot: [-11, -4, 26],
            far: [170, 0.9, 1],
            wind: [-3, -1.6],
          },
          'in',
        ],
        [400, { near: [24, 1, 1], weapon: 18, wind: [-0.8, -0.4] }],
        [580, priest],
      ],
    },
    // Turns once and lets the light out
    'radiant-pulse': {
      frames: [4, 5, 3],
      ms: [360, 460, 300],
      flips: [1, 2],
      keys: [
        [0, priest],
        [
          150,
          { near: [-20, 0.9, 1], weapon: -80, far: [170, 0.9, 1], lean: 0, rise: 3, wind: [3, 0] },
        ],
        [
          320,
          {
            near: [-86, 1, 1],
            weapon: -90,
            far: [-150, 0.8, 1],
            lean: -4,
            hip: [0, -30],
            rise: 9,
            nearFoot: [-4, -5, 45],
            farFoot: [3, -8, 40],
            wind: [-3, -2],
          },
        ],
        [420, { near: [-92, 1, 1], weapon: -92, far: [-30, 0.95, 1], rise: 10, wind: [0, -4.6] }],
        [820, { rise: 7, wind: [0.6, -3] }],
        [1120, priest],
      ],
    },
    // Prays, and a giant lotus opens around her
    'lotus-sanctuary': {
      frames: [10, 9, 5],
      ms: [1000, 1160, 520],
      expression: 'closed',
      keys: [
        [0, priest],
        [
          240,
          {
            near: [30, 0.7, 1],
            weapon: -86,
            far: [30, 0.72, 1],
            head: 10,
            lean: 6,
            hip: [0, -28],
            wind: [0, -1.4],
          },
        ],
        [
          620,
          {
            rise: 7,
            nearFoot: [-3, -5, 45],
            farFoot: [3, -7, 45],
            hip: [0, -30],
            lean: 2,
            wind: [1.2, -3.8],
          },
        ],
        [960, { rise: 11, wind: [-1.2, -4.4] }],
        [
          1050,
          {
            near: [-84, 1, 1],
            weapon: -88,
            far: [-140, 0.95, 1],
            head: -10,
            lean: -6,
            rise: 16,
            wind: [0, -5.4],
          },
          'out',
        ],
        [1600, { rise: 18, wind: [1.4, -5] }],
        [2160, { rise: 14, wind: [-1.4, -4] }],
        [2680, priest],
      ],
    },
  },
};
