// Small symbols for the buttons: talk, use, bag, journal, lock.
import { material, Painter, rgb } from '../render/paint.mjs';
import { gold, GOLD_LINE, leather, steel, white } from '../heroes/materials.mjs';

const page = material('7a5a3c b08c5c dcc090 f4e4bc fffaea', { ambient: 0.5 });
const cover = material('3a0d1c 6c1a30 a33444 d05c5c f09c84');
const INK = [rgb('#7a5a3c')];

export const SYMBOLS = {
  talk(painter) {
    painter.oval([0, -2], 12, 9, 0, white);
    painter.shape(
      [
        [-7, 3],
        [-1, 5],
        [-9, 12],
      ],
      white,
      { bevel: 1.4 },
    );
    for (const x of [-5, 0, 5]) {
      painter.oval([x, -2], 1.6, 1.6, 0, leather, { shadow: false });
    }
  },
  use(painter) {
    // An open hand
    for (const [x, top] of [
      [-5, -8],
      [-1.4, -11],
      [2.4, -10.4],
      [6, -7],
    ]) {
      painter.limb([x, 2], [x * 1.12, top], 2.1, 1.8, white);
    }
    painter.limb([-6, 6], [-11, -1], 2.4, 1.8, white);
    painter.shape(
      [
        [-7.6, 0],
        [8.2, 0],
        [7.4, 7],
        [4, 11],
        [-4, 11],
        [-8, 6],
      ],
      white,
      { bevel: 3, shadow: false },
    );
    painter.line(
      [
        [-5, 12],
        [5, 12],
      ],
      GOLD_LINE,
      { width: 2 },
    );
  },
  bag(painter) {
    painter.strand(
      [
        [-5, -7],
        [-4, -13],
        [4, -13],
        [5, -7],
      ],
      [1.3, 1.4, 1.4, 1.3],
      leather,
    );
    painter.shape(
      [
        [-9, -8],
        [9, -8],
        [12, 6],
        [9, 12],
        [-9, 12],
        [-12, 6],
      ],
      leather,
      { bevel: 5 },
    );
    painter.shape(
      [
        [-10, -9],
        [10, -9],
        [11, -1],
        [0, 5],
        [-11, -1],
      ],
      leather,
      { bevel: 2.6, light: () => 0.14 },
    );
    painter.oval([0, 3], 2.6, 2.8, 0, gold);
  },
  journal(painter) {
    painter.shape(
      [
        [-13, -9],
        [13, -9],
        [13, 11],
        [-13, 11],
      ],
      cover,
      { bevel: 2 },
    );
    for (const side of [-1, 1]) {
      painter.shape(
        [
          [0, -9],
          [side * 6, -11.4],
          [side * 11, -10],
          [side * 11, 8],
          [side * 6, 6.6],
          [0, 9],
        ],
        page,
        { bevel: 2 },
      );
      for (const y of [-6, -2.6, 0.8]) {
        painter.line(
          [
            [side * 3, y],
            [side * 8.6, y - 1],
          ],
          INK,
        );
      }
    }
  },
  lock(painter) {
    painter.strand(
      [
        [-5.6, 0],
        [-5.6, -9],
        [0, -13],
        [5.6, -9],
        [5.6, 0],
      ],
      [1.8, 1.8, 1.8, 1.8, 1.8],
      steel,
    );
    painter.shape(
      [
        [-9, -2],
        [9, -2],
        [9, 11],
        [-9, 11],
      ],
      gold,
      { bevel: 2.6 },
    );
    painter.oval([0, 3], 2, 2, 0, leather, { shadow: false });
    painter.limb([0, 3], [0, 7], 1, 1.4, leather, { shadow: false });
  },
};

export function symbol(id, size) {
  const painter = new Painter(size, size, size / 2, size / 2);
  SYMBOLS[id](painter);
  return painter.outline();
}
