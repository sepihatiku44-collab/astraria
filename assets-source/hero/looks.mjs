// The hair that heroes can choose. Colours are changed in the game: see apps/web/src/game/dyes.ts.
import { FEATURES, hair, head } from './figure.mjs';
import { honey } from './materials.mjs';

/** Sea wind has blown it to one side. */
const windblown = {
  colour: honey,
  open: 1.36,
  fringe: (a) => 0.3 - 0.24 * Math.abs(Math.sin(a * 2.9 + 0.9)) + 0.12 * Math.cos(a * 2),
  tufts: [
    // The crown, blown to one side
    [[3, 8.6, -1], [-5.4, 16.6, 1], 4, true],
    [[4.6, 8.6, -2], [3.4, 15.6, -5], 3.4, true],
    [[-4, 7.6, -1], [-12.6, 11.6, -1], 3.6, true],
    [[6, 6.4, -4], [12.6, 9.6, -7], 3.4, true],
    // The fringe
    [[1.5, 8.4, 8.4], [-5.2, 1.4, 11.4], 2.8],
    [[2.6, 8.4, 8.4], [3.4, 2, 11.6], 2.5],
    [[6, 7.4, 5.4], [9.6, 1.6, 6.4], 2.4],
    [[-6, 7.4, 5], [-10.2, 1, 5.6], 2.4],
    // The sides
    [[-9, 3, -1.4], [-12.8, -7.6, -0.6], 3],
    [[9, 3, -1.4], [12.8, -7.6, -0.6], 3],
    [[-9, 4, -4], [-15.6, -1.6, -5], 3.4],
    [[9, 4, -4], [15.6, -1.6, -5], 3.4],
    // The neck
    [[-6.4, 0, -7], [-10, -10, -9.4], 3.8],
    [[6.4, 0, -7], [10, -10, -9.4], 3.8],
    [[-1.6, 1, -9], [-3.6, -12, -11], 4.2],
    [[2.6, 1, -9], [4.4, -11.4, -11], 4.2],
  ],
};

/** Down to the chin, smooth, with a straight fringe. */
const bob = {
  colour: honey,
  open: 1.12,
  back: -0.95,
  fringe: (a) => 0.16 + 0.05 * Math.sin(a * 9),
  tufts: [
    [[-8.6, 3, 4], [-9.6, -9, 5.4], 3.6],
    [[8.6, 3, 4], [9.6, -9, 5.4], 3.6],
    [[-9.6, 2, -2], [-11, -10, -1.6], 4],
    [[9.6, 2, -2], [11, -10, -1.6], 4],
    [[-5.6, 0, -8], [-6, -10.6, -8.6], 4.6],
    [[5.6, 0, -8], [6, -10.6, -8.6], 4.6],
    [[0, 0, -9.6], [0, -11, -10], 4.6],
    [[1, 9, -1], [4.4, 14, 1], 1.7, true],
  ],
};

/** Falls down to the waist. */
const flowing = {
  colour: honey,
  open: 1.22,
  back: -0.9,
  fringe: (a) => 0.36 - 0.34 * Math.abs(Math.sin(a * 1.4)),
  tufts: [
    [[0.6, 9, 7.6], [-6.4, 2, 10.4], 2.8],
    [[0.6, 9, 7.6], [6.4, 2, 10.4], 2.8],
    // Before the shoulders
    [[-9.6, 3, 1], [-11, -17, 4.4], 3.2],
    [[9.6, 3, 1], [11, -17, 4.4], 3.2],
    // Down the back
    [[-8, 0, -5], [-10.6, -27, -8], 5, false, true],
    [[8, 0, -5], [10.6, -27, -8], 5, false, true],
    [[-3, 0, -9], [-4, -30, -11.6], 5.4, false, true],
    [[3, 0, -9], [4, -30, -11.6], 5.4, false, true],
  ],
};

/** Two high tails with ribbons of their own hair. */
const twinTails = {
  colour: honey,
  open: 1.26,
  fringe: (a) => 0.22 - 0.13 * Math.cos(a * 6),
  tufts: [
    [[1, 8.4, 8.4], [-2.6, 1.4, 11.6], 2.6],
    [[5, 8, 7.4], [7.4, 1.6, 9.6], 2.5],
    [[-5, 8, 7.4], [-9, 1.4, 8.4], 2.5],
    [[-9, 3, 1], [-11.4, -8, 3], 2.5],
    [[9, 3, 1], [11.4, -8, 3], 2.5],
    [[-8, 6, -4], [-14.4, 8.6, -5], 3.6],
    [[8, 6, -4], [14.4, 8.6, -5], 3.6],
    [[-13.6, 8, -5], [-19, -17, -6], 5],
    [[13.6, 8, -5], [19, -17, -6], 5],
  ],
};

/** Short, and it stands up whatever the wind does. */
const spiky = {
  colour: honey,
  open: 1.4,
  back: -0.55,
  fringe: (a) => 0.42 - 0.2 * Math.abs(Math.sin(a * 3.4)),
  tufts: [
    [[0, 8.4, 2], [1.6, 18.4, 3], 4.2, true],
    [[-5, 7.6, 1], [-9.6, 16, 2], 3.9, true],
    [[5, 7.6, 1], [11, 14.6, 2], 3.9, true],
    [[-3, 8, -4], [-5.6, 17, -8], 4, true],
    [[4, 8, -4], [6.4, 16, -9], 4, true],
    [[-8, 5, -3], [-16, 9, -4], 3.7, true],
    [[8, 5, -3], [16, 8, -4], 3.7, true],
    [[-2, 8.6, 7.6], [-6.6, 3.4, 11.6], 2.5],
    [[2.4, 8.6, 7.6], [4.4, 3, 11.8], 2.5],
    [[-9.4, 2, -2], [-13.4, -4, -2.4], 2.9],
    [[9.4, 2, -2], [13.4, -4, -2.4], 2.9],
    [[-4, 0, -8.6], [-7, -8, -11], 3.6],
    [[4, 0, -8.6], [7, -8, -11], 3.6],
  ],
};

/** Tied up high at the back, with a lock left out on one side. */
const ponytail = {
  colour: honey,
  open: 1.3,
  back: -0.6,
  fringe: (a) => 0.34 - 0.26 * Math.sin(a * 0.9 + 0.5) ** 2,
  tufts: [
    [[-2, 9, 7.6], [6.8, 3.4, 10.4], 3],
    [[-2, 9, 7.6], [-8.4, 3, 8.6], 2.6],
    [[9, 3, 1], [11.4, -10, 4], 2.6],
    [[-9, 3, 1], [-11, -5, 2.6], 2.2],
    [[0, 8, -7], [0, 13, -12], 4.4],
    [[0, 12, -11.6], [-3.4, -16, -15], 5.6, false, true],
    [[0, 12, -11.6], [4.6, -9, -17], 4, false, true],
  ],
};

export const hairs = { windblown, bob, flowing, 'twin-tails': twinTails, spiky, ponytail };
export const face = head({ eyes: '#2f9fb4', brow: '#7e4530' });
export const faces = Object.fromEntries(
  Object.entries(FEATURES).map(([name, features]) => [
    `face-${name}`,
    head({ eyes: '#2f9fb4', brow: '#7e4530', features }),
  ]),
);
/** pressed = below a hat. */
export const hairOf = (name, pressed) => hair(hairs[name], pressed);
