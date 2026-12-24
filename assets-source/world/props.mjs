// Houses, trees and things of Sunhaven Port. Each function returns { frames, frameRate, pivot }.
// The pivot is the middle of the front edge, where the thing touches the ground.
import { material, Painter, rgb } from '../render/paint.mjs';
import { clouds, noise } from '../render/energy.mjs';
import { gold, steel, white } from './materials.mjs';

const TAU = Math.PI * 2;
const plaster = material('8a6a72 bf9e94 e6cdb4 fbecd2 fffaf0', { ambient: 0.5 });
const timber = material('3a2024 63382c 8f5a38 bd8450 e2b27a', { ambient: 0.34 });
const coralRoof = material('54203a 8a2f48 c04c50 e87860 ffae88 ffd9b4', { ambient: 0.34 });
const tealRoof = material('123048 1c5468 2a8288 4cb4aa 8ce0c8 d0fbe4', { ambient: 0.34 });
const stone = material('3e3c58 646484 8f92ac bcc0d0 e2e6ea fbfbf4', { ambient: 0.38 });
const leaves = material('123c34 1c5c3c 2f8446 58ae50 92d466 d2f294', { ambient: 0.26 });
const blossoms = material('6a2450 a8406c de6a90 fa9cb0 ffcad0 fff0ea', { ambient: 0.3 });
const palmLeaf = material('10443c 1c6c48 38985a 70c868 b8ec84', { ambient: 0.34 });
const bark = material('2e1a22 4e2e2c 78503c a47850 cca070', { ambient: 0.36 });
const night = material('1c2850 2c4078 446cb0 80b4e4 d0f0ff', { shine: 0.8, ambient: 0.4 });
const warm = material('b8642c f0a848 ffd878 fff4c0 ffffff', { ambient: 0.72 });
const lumen = material('0f5a8c 1aa0c8 4ce0e0 a8fce4 f4ffd8 ffffff', { shine: 0.9, ambient: 0.5 });
const canvas = material('8c5a68 c88c8c f0c8b4 fff0dc ffffff', { ambient: 0.5 });
const red = material('6a1c3c a83250 e05a60 ff9080 ffc8ac', { ambient: 0.42 });
const sail = material('70688c a8a0b8 d8d4dc f6f4ee ffffff', { ambient: 0.5 });

const still = (width, height, footX, footY, draw, line = 0.4) => {
  const painter = new Painter(width, height, footX, footY);
  draw(painter);
  return {
    frames: [painter.outline(line)],
    frameRate: null,
    pivot: [footX / width, footY / height],
  };
};
const cycle = (count, frameRate, width, height, footX, footY, draw) => ({
  frames: Array.from({ length: count }, (_, i) => {
    const painter = new Painter(width, height, footX, footY);
    draw(painter, (i / count) * TAU, i);
    return painter.outline(0.4);
  }),
  frameRate,
  pivot: [footX / width, footY / height],
});
const rect = (x1, y1, x2, y2) => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

const cottage = (roof, seed) =>
  still(136, 134, 68, 130, (p) => {
    // Walls
    p.shape(rect(-50, -46, 50, 0), plaster, {
      bevel: 2,
      light: (x, y) => (clouds(x * 0.1, y * 0.1, seed) - 0.5) * 0.14 - (y < -38 ? 0.22 : 0),
    });
    p.shape(rect(-52, -7, 52, 1), stone, {
      bevel: 2,
      light: (x) => (noise(Math.floor(x / 7), seed) - 0.5) * 0.3 - (Math.abs(x % 7) < 1 ? 0.24 : 0),
    });
    for (const x of [-48, -17, 17, 48])
      p.shape(rect(x - 2.4, -46, x + 2.4, 0), timber, { bevel: 1.6 });
    // Door with a round top
    p.oval([0, -24], 12.4, 12, 0, stone);
    p.shape(rect(-12.4, -24, 12.4, 1), stone, { bevel: 1.5, shadow: false });
    p.oval([0, -23], 9.4, 9.6, 0, timber, {
      light: (u) => (Math.abs(Math.sin(u * 7)) < 0.2 ? -0.2 : 0),
    });
    p.shape(rect(-9.4, -23, 9.4, 1), timber, {
      bevel: 1,
      shadow: false,
      light: (x) => (Math.abs(x % 5) < 0.8 ? -0.18 : 0),
    });
    p.oval([5.6, -13], 1.3, 1.3, 0, gold);
    p.oval([0, -24], 3.4, 3.4, 0, warm);
    p.shape(rect(-15, -1, 15, 3), stone, { bevel: 1.6 });
    // Windows with flower boxes
    for (const x of [-33, 33]) {
      p.shape(rect(x - 10, -35, x + 10, -15), timber, { bevel: 1.6 });
      p.shape(rect(x - 7.6, -32.6, x + 7.6, -17.4), warm, {
        bevel: 1,
        light: (_, y) => (y > -22 ? -0.18 : 0),
      });
      p.line(
        [
          [x, -32],
          [x, -17],
        ],
        [rgb('#8f5a38')],
        { width: 1 },
      );
      p.line(
        [
          [x - 7, -25],
          [x + 7, -25],
        ],
        [rgb('#8f5a38')],
        { width: 1 },
      );
      p.shape(rect(x - 11, -14, x + 11, -9), timber, { bevel: 1.4 });
      for (let i = 0; i < 6; i++) {
        const at = [x - 9 + i * 3.6, -15 - (i % 2) * 1.6];
        p.oval(at, 2.6, 2.4, 0, i % 3 === seed % 3 ? red : i % 2 ? leaves : blossoms);
      }
    }
    // Chimney behind the roof
    p.shape(rect(26, -118, 38, -84), stone, {
      bevel: 2,
      light: (x, y) => (Math.abs(y % 6) < 1 ? -0.2 : 0),
    });
    p.shape(rect(24, -121, 40, -116), stone, { bevel: 1.6 });
    // Roof: seen from above, so it is higher than the wall
    const tiles = (x, y) => {
      const row = Math.floor((y + 200) / 8);
      const inRow = (y + 200) / 8 - row;
      const across = (x + (row % 2) * 5) / 10;
      const place = across - Math.floor(across) - 0.5;
      const edge = 0.86 - 1.3 * place * place;
      return (
        (inRow > edge ? -0.26 : 0.1 - inRow * 0.16) +
        (noise(Math.floor(across) + seed, row, 2) - 0.5) * 0.2
      );
    };
    p.shape(
      [
        [-44, -100],
        [-30, -108],
        [30, -108],
        [44, -100],
        [63, -46],
        [58, -38],
        [-58, -38],
        [-63, -46],
      ],
      roof,
      { bevel: 5, light: tiles, tilt: [0, -0.3] },
    );
    p.limb([-32, -107], [32, -107], 3.4, 3.4, roof, { light: () => 0.12 });
    p.limb([-60, -40], [60, -40], 2.4, 2.4, timber);
    // A little window in the roof
    p.shape(
      [
        [-13, -60],
        [-13, -73],
        [0, -85],
        [13, -73],
        [13, -60],
      ],
      plaster,
      { bevel: 1.6 },
    );
    p.oval([0, -69], 5.8, 5.8, 0, timber);
    p.oval([0, -69], 4.2, 4.2, 0, night);
    p.limb([-17, -70], [0, -87], 2.6, 2.6, roof);
    p.limb([0, -87], [17, -70], 2.6, 2.6, roof);
  });

const tree = (leaf, seed) =>
  still(92, 104, 46, 98, (p) => {
    p.strand(
      [
        [0, -46],
        [-1, -24],
        [1, -2],
      ],
      [5, 5.4, 7.4],
      bark,
      { light: (t, nx) => Math.sin(nx * 7) * 0.1 },
    );
    p.limb([-2, -3], [-10, 1], 4, 1.8, bark);
    p.limb([3, -3], [11, 1], 4, 1.8, bark);
    const blobs = [
      [-20, -44, 17],
      [20, -44, 17],
      [0, -40, 19],
      [-24, -60, 16],
      [24, -61, 16],
      [0, -58, 23],
      [-12, -76, 17],
      [13, -77, 16],
      [0, -84, 13],
    ];
    for (const [x, y, r] of blobs) {
      p.oval([x, y], r, r * 0.9, 0, leaf, {
        cut: (u, v) =>
          u * u + v * v > 0.8 + 0.4 * noise((x + u * r) * 0.45, (y + v * r) * 0.45, seed),
        light: (u, v) =>
          (clouds((x + u * r) * 0.28, (y + v * r) * 0.28, seed) - 0.5) * 0.62 -
          (y > -46 ? 0.12 : 0),
      });
    }
    if (leaf === leaves)
      for (const [x, y] of [
        [-16, -52],
        [18, -66],
        [4, -44],
        [-6, -78],
      ])
        p.oval([x, y], 2.6, 2.6, 0, red);
  });

const palm = () =>
  still(100, 122, 48, 116, (p) => {
    p.strand(
      [
        [-2, 0],
        [-3, -26],
        [4, -50],
        [9, -70],
      ],
      [5.6, 4.2, 3.6, 3],
      bark,
      { light: (t) => (Math.sin(t * 58) > 0.5 ? -0.16 : 0.08) },
    );
    const top = [9, -71];
    for (const [dx, dy, drop] of [
      [-34, -4, 20],
      [-26, -18, 6],
      [34, -4, 20],
      [27, -18, 6],
      [-15, 6, 24],
      [17, 7, 24],
      [2, -24, 0],
    ]) {
      const end = [top[0] + dx, top[1] + dy + drop];
      const middle = [top[0] + dx * 0.55, top[1] + dy - 5];
      p.strand([top, middle, end], [2.4, 5.6, 0.6], palmLeaf, {
        light: (t, nx, ny) => (Math.abs(nx + ny) < 0.24 ? 0.2 : Math.sin(t * 40) * 0.1),
      });
    }
    for (const [x, y] of [
      [5, -66],
      [12, -65],
      [9, -62],
    ])
      p.oval([x, y], 3.6, 3.8, 0, timber);
  });

const bush = () =>
  still(44, 34, 22, 30, (p) => {
    for (const [x, y, r] of [
      [-10, -8, 9.5],
      [10, -8, 9.5],
      [0, -12, 12],
    ]) {
      p.oval([x, y], r, r * 0.86, 0, leaves, {
        light: (u, v) => (clouds((x + u * r) * 0.35, (y + v * r) * 0.35, 4) - 0.5) * 0.6,
      });
    }
    for (const [x, y] of [
      [-10, -11],
      [-3, -17],
      [7, -13],
      [13, -7],
      [-2, -6],
    ]) {
      p.oval([x, y], 2.5, 2.3, 0, blossoms);
      p.oval([x, y], 0.9, 0.9, 0, gold, { shadow: false });
    }
  });

const crate = () =>
  still(34, 38, 17, 34, (p) => {
    p.shape(rect(-12, -28, 12, -17), timber, {
      bevel: 1.6,
      light: (_, y) => 0.18 - (Math.abs(y % 4) < 0.9 ? 0.2 : 0),
    });
    p.shape(rect(-12, -17, 12, 0), timber, {
      bevel: 2,
      light: (_, y) => (Math.abs(y % 5) < 0.9 ? -0.18 : 0),
    });
    p.limb([-10, -15], [10, -2], 1.7, 1.7, timber, { light: () => 0.12 });
    for (const x of [-10.6, 10.6])
      p.shape(rect(x - 1.6, -17, x + 1.6, 0), timber, { bevel: 1.2, light: () => 0.1 });
  });

const barrel = () =>
  still(30, 38, 15, 34, (p) => {
    p.limb([0, -21], [0, -6], 9, 9, timber, {
      bulge: 1.8,
      light: (_, x) => (Math.abs(x % 4) < 0.8 ? -0.16 : 0),
    });
    p.oval([0, -25], 8.6, 4, 0, timber, { light: () => 0.16 });
    p.oval([0, -25], 6.4, 2.7, 0, night);
    for (const y of [-18, -6])
      p.line(
        [
          [-9.6, y],
          [-4, y + 2],
          [4, y + 2],
          [9.6, y],
        ],
        ['#e2e6ea', '#8f92ac', '#646484'].map(rgb),
        { width: 2 },
      );
  });

const lamp = () =>
  still(28, 74, 14, 70, (p) => {
    p.limb([0, -1], [0, -3], 5, 4, stone);
    p.limb([0, -4], [0, -48], 2, 1.6, steel);
    p.limb([-6, -47], [6, -47], 1.4, 1.4, steel);
    p.shape(
      [
        [-6, -60],
        [6, -60],
        [4.4, -48],
        [-4.4, -48],
      ],
      warm,
      { bevel: 1.4 },
    );
    p.line(
      [
        [0, -60],
        [0, -48],
      ],
      [rgb('#b8642c')],
    );
    p.shape(
      [
        [-8, -59],
        [0, -67],
        [8, -59],
      ],
      tealRoof,
      { bevel: 2 },
    );
  });

const stall = () =>
  still(84, 78, 42, 72, (p) => {
    for (const x of [-33, 33]) p.shape(rect(x - 2, -52, x + 2, 0), timber, { bevel: 1.4 });
    p.shape(rect(-34, -46, 34, -20), night, { bevel: 1, light: () => -0.3 });
    p.shape(rect(-36, -26, 36, -17), timber, { bevel: 1.6, light: () => 0.16 });
    p.shape(rect(-36, -17, 36, 1), timber, {
      bevel: 1.6,
      light: (x) => (Math.abs(x % 9) < 1 ? -0.2 : 0),
    });
    // Fruit and fish
    [red, gold, red, leaves, gold, red, lumen, lumen, gold].forEach((mat, i) =>
      p.oval([-29 + i * 7.2, -27 - (i % 2)], 3.8, 3.5, 0, mat),
    );
    // A striped roof with a wavy edge
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i / 8, (i + 1) / 8];
      const [x1, x2] = [-40 + 80 * a, -40 + 80 * b];
      const mat = i % 2 ? canvas : red;
      p.shape(
        [
          [-33 + 66 * a, -66],
          [-33 + 66 * b, -66],
          [x2, -47],
          [x1, -47],
        ],
        mat,
        { bevel: 1, tilt: [0, -0.4] },
      );
      p.oval([(x1 + x2) / 2, -46], 5, 4.6, 0, mat, { cut: (_, v) => v < -0.1 });
    }
  });

const signpost = () =>
  still(48, 50, 24, 46, (p) => {
    p.limb([0, 0], [0, -34], 2.4, 2.2, timber);
    p.shape(
      [
        [-16, -36],
        [13, -36],
        [20, -30],
        [13, -24],
        [-16, -24],
      ],
      timber,
      { bevel: 1.8, light: () => 0.12 },
    );
    p.line(
      [
        [-11, -32],
        [8, -32],
      ],
      [rgb('#63382c')],
    );
    p.line(
      [
        [-11, -28],
        [4, -28],
      ],
      [rgb('#63382c')],
    );
    p.shape(
      [
        [14, -21],
        [-10, -21],
        [-16, -16.5],
        [-10, -12],
        [14, -12],
      ],
      timber,
      { bevel: 1.6 },
    );
  });

const fence = () =>
  still(40, 30, 20, 26, (p) => {
    for (const y of [-14, -6])
      p.shape(rect(-17, y - 1.7, 17, y + 1.7), timber, { bevel: 1.2, light: () => 0.1 });
    for (const x of [-11, 0, 11])
      p.shape(
        [
          [x - 2.8, 0],
          [x - 2.8, -17],
          [x, -21],
          [x + 2.8, -17],
          [x + 2.8, 0],
        ],
        canvas,
        { bevel: 1.4 },
      );
  });

const rock = () =>
  still(46, 36, 23, 30, (p) => {
    p.oval([-7, -9], 13, 11, 0, stone, { light: (u, v) => (clouds(u * 2, v * 2, 3) - 0.5) * 0.5 });
    p.oval([9, -7], 10, 8.4, 0, stone, {
      light: (u, v) => (clouds(u * 2 + 4, v * 2, 3) - 0.5) * 0.5,
    });
    p.oval([-9, -17], 7, 3, -10, leaves, { shadow: false });
    p.oval([10, -14], 4, 2, 0, leaves, { shadow: false });
  });

const boat = () =>
  cycle(4, 2, 116, 96, 58, 80, (p, turn) => {
    const y = Math.round(Math.sin(turn) * 1.2);
    p.limb([4, -20 + y], [4, -74 + y], 2, 1.6, timber);
    p.shape(
      [
        [7, -72 + y],
        [38, -30 + y],
        [7, -25 + y],
      ],
      sail,
      { bevel: 4, light: (x, yy) => (Math.abs((yy - y + 100) % 14) < 5 ? 0 : -0.08) },
    );
    p.shape(
      [
        [1, -64 + y],
        [1, -28 + y],
        [-22, -26 + y],
      ],
      red,
      { bevel: 3 },
    );
    p.shape(
      [
        [4, -75 + y],
        [18, -79 + y],
        [4, -83 + y],
      ],
      tealRoof,
      { bevel: 1 },
    );
    p.oval([0, -18 + y], 44, 9, 0, timber, { light: () => -0.2 });
    p.shape(
      [
        [-47, -21 + y],
        [-38, -17 + y],
        [0, -13 + y],
        [38, -17 + y],
        [47, -21 + y],
        [38, -2 + y],
        [24, 5 + y],
        [-24, 5 + y],
        [-38, -2 + y],
      ],
      timber,
      { bevel: 4, light: (_, yy) => (Math.abs((yy - y + 60) % 6) < 1 ? -0.16 : 0.04) },
    );
    p.line(
      [
        [-46, -19 + y],
        [-20, -14 + y],
        [20, -14 + y],
        [46, -19 + y],
      ],
      ['#fff0dc', '#f0c8b4'].map(rgb),
      { width: 2 },
    );
  });

const bollard = () =>
  still(20, 28, 10, 24, (p) => {
    p.limb([0, 0], [0, -14], 5, 4.6, timber);
    p.oval([0, -15], 5.6, 3, 0, stone);
    p.line(
      [
        [-5, -7],
        [0, -5],
        [5, -7],
      ],
      ['#fbecd2', '#e6cdb4'].map(rgb),
      { width: 3 },
    );
  });

const flowers = (petal, seed) =>
  still(
    28,
    20,
    14,
    17,
    (p) => {
      for (const [i, x, y] of [
        [0, -7, -4],
        [1, 6, -3],
        [2, 0, -8],
        [3, -2, -1],
        [4, 9, -9],
      ]) {
        const at = [x + noise(i, seed) * 2, y - noise(i, seed, 3) * 2];
        p.oval([at[0] + 2.4, at[1] + 2], 2.4, 1.2, 30, leaves, { shadow: false });
        p.oval([at[0] - 2.4, at[1] + 2], 2.4, 1.2, -30, leaves, { shadow: false });
        for (let n = 0; n < 5; n++) {
          const a = (n / 5) * TAU + i;
          p.oval([at[0] + Math.cos(a) * 1.7, at[1] + Math.sin(a) * 1.5], 1.5, 1.4, 0, petal, {
            shadow: false,
          });
        }
        p.oval(at, 0.9, 0.9, 0, petal === gold ? white : gold, { shadow: false });
      }
    },
    0.72,
  );
const seaFlowers = material('28348c 4860d0 7c9cfc b8d4ff ffffff', { ambient: 0.5 });
const tuft = () =>
  still(
    20,
    16,
    10,
    13,
    (p) => {
      for (const [x, tip, h] of [
        [-4, -7, 7],
        [-1, -2, 10],
        [2, 4, 9],
        [5, 8, 6],
      ])
        p.limb([x, 0], [tip, -h], 1.2, 0.4, leaves);
    },
    0.8,
  );

/** The heart of the town: a stone bowl of light with a floating crystal. */
const well = () =>
  cycle(10, 9, 104, 118, 52, 100, (p, turn, i) => {
    const float = Math.sin(turn) * 2.2;
    p.oval([0, 0], 42, 16, 0, stone, { light: (u) => (noise(Math.floor(u * 9), 1) - 0.5) * 0.24 });
    p.oval([0, -5], 36, 13, 0, stone, { light: () => 0.1 });
    p.shape(
      [
        [-31, -8],
        [31, -8],
        [29, -19],
        [-29, -19],
      ],
      stone,
      { bevel: 2, shadow: false },
    );
    p.oval([0, -20], 31, 12, 0, stone, {
      light: (u) => 0.1 + (Math.abs((u * 6) % 1) < 0.1 ? -0.2 : 0),
    });
    p.oval([0, -20], 25.5, 9, 0, lumen, {
      flat: 0.2,
      light: (u, v) => {
        const far = Math.hypot(u, v);
        return 0.16 * Math.sin(far * 13 - turn) + 0.24 * (1 - far) - 0.2;
      },
    });
    for (const side of [-1, 1]) {
      const x = side * 33;
      p.limb([x, -14], [x, -32], 3.4, 2.8, stone);
      p.oval([x, -36], 4, 4.4, 0, gold);
      p.oval([x, -36], 2, 2.4, 0, lumen);
    }
    // The crystal: three faces, each with its own light
    const y = -54 + float;
    const spin = Math.sin(turn) * 3;
    p.shape(
      [
        [-11, y - 4],
        [0, y - 27],
        [spin, y + 1],
      ],
      lumen,
      { bevel: 1, tilt: [-0.9, -0.4], shadow: false },
    );
    p.shape(
      [
        [11, y - 4],
        [0, y - 27],
        [spin, y + 1],
      ],
      lumen,
      { bevel: 1, tilt: [0.8, -0.1], shadow: false },
    );
    p.shape(
      [
        [-11, y - 4],
        [spin, y + 1],
        [0, y + 22],
      ],
      lumen,
      { bevel: 1, tilt: [-0.5, 0.5], shadow: false },
    );
    p.shape(
      [
        [11, y - 4],
        [spin, y + 1],
        [0, y + 22],
      ],
      lumen,
      { bevel: 1, tilt: [0.9, 0.8], shadow: false },
    );
    for (let n = 0; n < 3; n++) {
      const a = (n / 3) * TAU + (i / 10) * (TAU / 3);
      const place = [Math.cos(a) * 21, y + 4 + Math.sin(a) * 7];
      p.shape(
        [
          [place[0] - 2.4, place[1]],
          [place[0], place[1] - 5],
          [place[0] + 2.4, place[1]],
          [place[0], place[1] + 5],
        ],
        lumen,
        { bevel: 1 },
      );
    }
  });

const hay = material('7a4a20 b07a2c dcae48 f6d878 fff2b0', { ambient: 0.42 });
const clover = material('1c5c3c 2f8446 58b450 98dc6c dcf8a4', { ambient: 0.4 });

/** The mill of Clovermeadow. Its sails turn slowly. */
const windmill = () =>
  cycle(8, 8, 150, 172, 75, 160, (p, _turn, i) => {
    p.shape(
      [
        [-32, 0],
        [-22, -84],
        [22, -84],
        [32, 0],
      ],
      plaster,
      {
        bevel: 9,
        light: (x, y) => (clouds(x * 0.1, y * 0.1, 6) - 0.5) * 0.16 - (y < -76 ? 0.2 : 0),
      },
    );
    p.shape(
      [
        [-34, 2],
        [-31.4, -13],
        [31.4, -13],
        [34, 2],
      ],
      stone,
      { bevel: 3, light: (x) => (noise(Math.floor(x / 8), 3) - 0.5) * 0.3 },
    );
    p.oval([0, -24], 11, 11, 0, timber);
    p.shape(rect(-11, -24, 11, 1), timber, {
      bevel: 1.4,
      shadow: false,
      light: (x) => (Math.abs(x % 5) < 0.8 ? -0.2 : 0),
    });
    p.oval([6, -13], 1.4, 1.4, 0, gold);
    p.oval([0, -53], 6.4, 7, 0, timber);
    p.oval([0, -53], 4.4, 5, 0, warm);
    p.shape(
      [
        [-28, -80],
        [-17, -100],
        [0, -113],
        [17, -100],
        [28, -80],
      ],
      coralRoof,
      { bevel: 6, light: (_, y) => (Math.abs(y % 7) < 1 ? -0.2 : 0) },
    );
    p.oval([0, -115], 3, 3, 0, gold);
    // Four sails: after a quarter turn they look the same again
    const hub = [0, -88];
    for (let n = 0; n < 4; n++) {
      const a = ((n + i / 8) / 4) * TAU + 0.3;
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      const at = (far, side) => [hub[0] + ux * far - uy * side, hub[1] + uy * far + ux * side];
      p.shape([at(15, 1), at(62, 1), at(62, 14), at(15, 11)], n % 2 ? sail : red, {
        bevel: 1.6,
        light: (x, y) =>
          Math.abs(((x - hub[0]) * ux + (y - hub[1]) * uy) % 12) < 1.4 ? -0.24 : 0.06,
      });
      p.limb(hub, at(65, 0), 1.9, 1.4, timber);
    }
    p.oval(hub, 5, 5, 0, timber);
    p.oval(hub, 2.6, 2.6, 0, gold);
  });

const hayBale = () =>
  still(48, 38, 24, 33, (p) => {
    p.limb([-9, -13], [9, -13], 12.4, 12.4, hay, {
      light: (_, x, y) => (noise(x * 0.4, y * 1.6, 2) - 0.5) * 0.4,
    });
    p.oval([12, -13], 8, 12, 0, hay, {
      light: (u, v) => Math.sin(Math.hypot(u, v) * 13) * 0.16,
    });
    for (const x of [-10, -1])
      p.line(
        [
          [x, -25],
          [x - 1.6, -13],
          [x, -2],
        ],
        ['#8f5a38', '#63382c'].map(rgb),
      );
  });

/** A stone of the old people, with a sign that still glows. */
const oldStone = () =>
  still(40, 70, 20, 63, (p) => {
    p.shape(
      [
        [-13, 0],
        [-11, -40],
        [-3, -54],
        [8, -50],
        [12, -34],
        [13, 0],
      ],
      stone,
      { bevel: 6, light: (x, y) => (clouds(x * 0.16, y * 0.16, 9) - 0.5) * 0.5 },
    );
    p.oval([-6, -3], 9, 4, 0, clover);
    p.oval([8, -2], 7, 3.4, 0, clover);
    p.oval([-4, -51], 6, 2.6, -40, clover, { shadow: false });
    p.oval([0, -28], 5, 5, 0, lumen, { cut: (u, v) => Math.hypot(u, v) < 0.56, shadow: false });
    p.limb([0, -21], [0, -13], 1, 1, lumen, { shadow: false });
    p.limb([-4, -16], [4, -16], 1, 1, lumen, { shadow: false });
  });

const cloverPatch = () =>
  still(
    34,
    22,
    17,
    18,
    (p) => {
      for (const [n, x, y] of [
        [0, -9, -3],
        [1, 2, -7],
        [2, 9, -2],
        [3, -2, -1],
        [4, -8, -10],
        [5, 11, -10],
      ]) {
        const leavesOf = n === 1 ? 4 : 3;
        for (let k = 0; k < leavesOf; k++) {
          const a = (k / leavesOf) * TAU + n;
          p.oval([x + Math.cos(a) * 2.5, y + Math.sin(a) * 2], 2.4, 2, 0, clover, {
            shadow: false,
          });
        }
        p.oval([x, y], 0.8, 0.8, 0, white, { shadow: false });
      }
    },
    0.7,
  );

/** The way between the town and the fields. */
const gate = () =>
  still(60, 128, 30, 118, (p) => {
    p.shape(rect(-9, -100, 9, -58), stone, {
      bevel: 3,
      light: (_, y) => (Math.abs(y % 9) < 1 ? -0.2 : 0),
    });
    p.shape(rect(-6, -80, 6, -12), timber, {
      bevel: 2,
      light: (_, y) => (Math.abs(y % 7) < 1 ? -0.24 : 0),
    });
    for (const y of [-66, -40, -18]) p.shape(rect(-7, y, 7, y + 4), steel, { bevel: 1.4 });
    p.shape(rect(-12, -34, 12, 2), stone, {
      bevel: 3,
      light: (_, y) => (Math.abs(y % 9) < 1 ? -0.2 : 0),
    });
    p.shape(
      [
        [-15, -100],
        [0, -114],
        [15, -100],
        [15, -96],
        [-15, -96],
      ],
      coralRoof,
      { bevel: 2.4 },
    );
    p.oval([0, -26], 6, 6, 0, gold);
    p.oval([0, -26], 3.4, 3.4, 0, lumen);
  });

export const PROPS = {
  'cottage-coral': cottage(coralRoof, 1),
  'cottage-teal': cottage(tealRoof, 2),
  'lumen-well': well(),
  'tree-round': tree(leaves, 3),
  'tree-blossom': tree(blossoms, 8),
  palm: palm(),
  bush: bush(),
  crate: crate(),
  barrel: barrel(),
  lamp: lamp(),
  stall: stall(),
  signpost: signpost(),
  fence: fence(),
  rock: rock(),
  boat: boat(),
  bollard: bollard(),
  'garden-gate': gate(),
  windmill: windmill(),
  'hay-bale': hayBale(),
  'old-stone': oldStone(),
  'clover-patch': cloverPatch(),
  'flowers-sun': flowers(gold, 1),
  'flowers-sea': flowers(seaFlowers, 5),
  'grass-tuft': tuft(),
};
