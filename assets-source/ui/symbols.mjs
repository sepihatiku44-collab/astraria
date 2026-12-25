// Numbers, signs and icons for the HUD, drawn as text: one letter per pixel.
import { rgb } from '../render/paint.mjs';
import { Picture } from '../render/picture.mjs';

const DIGITS = {
  0: '.##.|#..#|#..#|#..#|#..#|.##.',
  1: '.#.|##.|.#.|.#.|.#.|###',
  2: '###.|...#|..#.|.#..|#...|####',
  3: '###.|...#|.##.|...#|...#|###.',
  4: '..#.|.##.|#.#.|####|..#.|..#.',
  5: '####|#...|###.|...#|...#|###.',
  6: '.##.|#...|###.|#..#|#..#|.##.',
  7: '####|...#|..#.|..#.|.#..|.#..',
  8: '.##.|#..#|.##.|#..#|#..#|.##.',
  9: '.##.|#..#|#..#|.###|...#|.##.',
};
const STYLES = {
  digit: ['#ffffff', '#ffe9b0', '#3a2148'],
  'digit-critical': ['#fff6a0', '#ffb038', '#6a1c3c'],
  'digit-heal': ['#f0ffc0', '#8cf07c', '#14482c'],
  'digit-hurt': ['#ffd0d0', '#ff6070', '#4c0f2c'],
};

/** Text to a picture with a dark line around it. */
function outlined(text, [top, low, dark]) {
  const rows = text.split('|');
  const width = Math.max(...rows.map((row) => row.length));
  const picture = new Picture(width + 2, rows.length + 2);
  const on = (x, y) => rows[y]?.[x] === '#';
  for (let y = -1; y <= rows.length; y++) {
    for (let x = -1; x <= width; x++) {
      if (on(x, y)) picture.set(x + 1, y + 1, rgb(y < rows.length / 2 ? top : low));
      else if ([-1, 0, 1].some((i) => [-1, 0, 1].some((j) => on(x + i, y + j))))
        picture.set(x + 1, y + 1, rgb(dark));
    }
  }
  return picture;
}
export const digits = () =>
  Object.entries(STYLES).flatMap(([style, colours]) =>
    Object.entries(DIGITS).map(([digit, text]) => [`${style}-${digit}`, outlined(text, colours)]),
  );

const ALERT = '.##.|####|####|####|.##.|.##.|....|.##.|.##.';
const TALK =
  '..##########..|.############.|##############|###..#..#..###|###..#..#..###|##############|.############.|..##########..|......###.....|......##......';
/** Over the head of someone who has a new quest, or a reward. */
const SIGNS = {
  new: '.###.|#####|#####|#####|.###.|.###.|.###.|..#..|.....|.###.|.###.',
  ready: '.####.|######|##..##|....##|...###|..###.|..##..|..##..|......|..##..|..##..',
};
export const sign = (id) => outlined(SIGNS[id], ['#fff6a0', '#ffc038', '#5c2430']);
export const alert = () => outlined(ALERT, ['#fff0a0', '#ff8038', '#5c1430']);
export const talk = () => outlined(TALK, ['#ffffff', '#ffe9c8', '#3a2148']);

/**
 * A beam that stands on the ground and melts into the sky. It has its own colours, from its edge to its
 * heart: light that is only added would be yellow or white on a meadow.
 */
export function beam(width, height, colours) {
  const picture = new Picture(width, height);
  const [edge, body, heart] = colours.map(rgb);
  for (let y = 0; y < height; y++) {
    const up = (height - y) / height;
    // Wide at its foot, like light that falls on the ground
    const half = (width / 2) * (0.5 + 0.2 * up + 0.5 * Math.max(0, 1 - up * 8) ** 2);
    for (let x = 0; x < width; x++) {
      const far = Math.abs(x + 0.5 - width / 2) / half;
      if (far >= 1) continue;
      const colour = far < 0.26 ? heart : far < 0.62 ? body : edge;
      const light = (far < 0.62 ? 0.95 : 0.5) * Math.min(1, 1.35 * (1 - up));
      const alpha = Math.round(light * 10) * 25;
      if (alpha > 0) picture.set(x, y, colour, alpha);
    }
  }
  return picture;
}

/** The soft dark spot below everyone. */
export function shadow(width, height) {
  const picture = new Picture(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const far =
        ((x + 0.5 - width / 2) / (width / 2)) ** 2 + ((y + 0.5 - height / 2) / (height / 2)) ** 2;
      if (far < 1) picture.set(x, y, [22, 26, 66], far < 0.62 ? 104 : 60);
    }
  }
  return picture;
}
