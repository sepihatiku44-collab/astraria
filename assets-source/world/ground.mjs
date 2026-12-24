// Paints the whole ground of a map as one picture from its letters. Borders between two kinds of
// ground are bent by noise, so no tile edge can be seen. Water stays empty: the game moves it below.
import { clouds, noise, seeded, smooth } from '../render/energy.mjs';
import { rgb } from '../render/paint.mjs';
import { Picture } from '../render/picture.mjs';

const ramp = (text) => text.split(' ').map((hex) => rgb(`#${hex}`));
const COLOURS = {
  '.': ramp('2f7a48 3f9250 55a856 70bd5c 90d068'),
  ',': ramp('4c9a48 66b04c 84c654 a6d860 c8e878'),
  s: ramp('b48a68 d4ac7c ecca94 f8e0ac fff0c8'),
  '#': ramp('6c607c 9a8c98 c0b0ac dccdba f2e6d0'),
  '=': ramp('5c3430 84503c ac7448 cc9860 e6bc84'),
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (n) => (n + 0.5) / 16 - 0.5,
);
const FOAM = rgb('#f4fff8');
const SHALLOW = rgb('#8cf0e0');

/** What lies on top of what: grass grows over the edge of everything else. */
const OVER = { ',': 3, '.': 3, '#': 2, s: 1, '=': 4, '~': 0 };

export function paintGround({ ground, tileSize, props }, shadows) {
  const [width, height] = [ground[0].length * tileSize, ground.length * tileSize];
  const letter = (x, y) => {
    const row = ground[Math.min(ground.length - 1, Math.max(0, Math.floor(y / tileSize)))];
    return row[Math.min(row.length - 1, Math.max(0, Math.floor(x / tileSize)))];
  };
  const kinds = new Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const plain = letter(x, y);
      const dx =
        (clouds(x * 0.03, y * 0.03, 1) - 0.5) * 52 + (noise(x * 0.17, y * 0.17, 4) - 0.5) * 5;
      const dy =
        (clouds(x * 0.03 + 40, y * 0.03, 2) - 0.5) * 52 + (noise(x * 0.17, y * 0.17, 9) - 0.5) * 5;
      const bent = letter(x + dx, y + dy);
      // Planks are straight, and nothing else may lie where planks are
      kinds[y * width + x] =
        plain === '=' ? '=' : bent === '=' ? (plain === '=' ? '=' : '~') : bent;
    }
  }
  // Around the dock the bend finds planks: the letter itself decides there
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (kinds[y * width + x] === '~' && letter(x, y) !== '~') {
        const dx = (clouds(x * 0.03, y * 0.03, 1) - 0.5) * 52;
        const dy = (clouds(x * 0.03 + 40, y * 0.03, 2) - 0.5) * 52;
        if (letter(x + dx, y + dy) === '=') kinds[y * width + x] = letter(x, y);
      }
    }
  }
  const kind = (x, y) =>
    kinds[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];
  const shade = new Float32Array(width * height);
  for (const { propId, x, y } of props) {
    const size = shadows[propId];
    if (size) dropShadow(shade, width, height, x + size[2], y + (size[3] ?? 0), size[0], size[1]);
  }

  const stones = cobbles(width, height);
  const picture = new Picture(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const here = kind(x, y);
      if (here === '~') {
        paintShore(picture, kind, x, y);
        continue;
      }
      const colours = COLOURS[here];
      let tone;
      const patch = clouds(x * 0.022, y * 0.03, 7);
      if (here === '.' || here === ',') {
        tone = 0.28 + patch * 0.55 + (noise(x * 0.5, y * 0.24, 3) - 0.5) * 0.18;
      } else if (here === 's') {
        const ripple = Math.sin(y * 0.55 + noise(x * 0.04, y * 0.04) * 9) * 0.06;
        tone = 0.52 + (patch - 0.5) * 0.6 + ripple + (noise(x * 0.9, y * 0.9, 5) - 0.5) * 0.14;
      } else if (here === '#') {
        tone = stones(x, y) + (patch - 0.5) * 0.24;
      } else {
        const row = Math.floor(y / 8);
        const inRow = y % 8;
        const joint = (x + (row % 3) * 37) % 96;
        tone =
          0.62 +
          (noise(row, Math.floor((x + (row % 3) * 37) / 96), 6) - 0.5) * 0.36 +
          (noise(x * 0.06, y * 0.9, 8) - 0.5) * 0.26;
        if (inRow === 0) tone += 0.2;
        if (inRow === 7) tone = 0.08;
        if (joint < 1) tone = 0.12;
        if ((joint === 4 || joint === 92) && inRow === 3) tone = 0.05;
      }
      // Where something higher ends, its edge throws a small shadow on what is below it
      const above = kind(x, y - 1);
      const above3 = kind(x, y - 3);
      if (OVER[above] > OVER[here] && above !== here) tone = 0.02;
      else if (OVER[above3] > OVER[here] && above3 !== here) tone -= 0.26;
      const below = kind(x, y + 1);
      if ((here === '.' || here === ',') && below !== here && OVER[below] < 3) tone = 0.05;
      else if ((here === '.' || here === ',') && OVER[kind(x, y + 3)] < 3) tone += 0.2;
      if (
        here === 's' &&
        [4, 9].some((far) => [kind(x, y + far), kind(x - far, y), kind(x + far, y)].includes('~'))
      )
        tone -= 0.24;
      if (here === '=' && (kind(x - 2, y) !== '=' || kind(x + 2, y) !== '='))
        tone = 0.2 + (inside(x) ? 0.1 : 0);
      const at = Math.floor(tone * colours.length + BAYER[(y % 4) * 4 + (x % 4)] * 0.7);
      const colour = colours[Math.min(colours.length - 1, Math.max(0, at))];
      const dark = shade[y * width + x] > 0.5 + BAYER[(y % 4) * 4 + (x % 4)] * 0.5;
      picture.set(x, y, dark ? [colour[0] * 0.62, colour[1] * 0.68, colour[2] * 0.82] : colour);
    }
  }
  sprinkle(picture, kind, width, height);
  return picture;
}
const inside = (x) => x % 2 === 0;

/** Rounded stones of different size, lit from the upper left. */
function cobbles(width) {
  const size = 11;
  const columns = Math.ceil(width / size) + 2;
  return (x, y) => {
    let [first, second, best] = [Infinity, Infinity, null];
    const [cx, cy] = [Math.floor(x / size), Math.floor(y / (size * 0.8))];
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const [gx, gy] = [cx + i, cy + j];
        const px = (gx + 0.2 + noise(gx, gy, 1) * 0.6 + (gy % 2) * 0.3) * size;
        const py = (gy + 0.2 + noise(gx, gy, 2) * 0.6) * size * 0.8;
        const far = Math.hypot(x - px, (y - py) * 1.15);
        if (far < first) {
          second = first;
          first = far;
          best = [px, py, gx + gy * columns];
        } else if (far < second) second = far;
      }
    }
    const gap = second - first;
    if (gap < 1.3) return 0.12;
    const light = -(x - best[0] + (y - best[1])) / size;
    return 0.66 + light * 0.2 + (noise(best[2] * 3.7, 1.5, 2) - 0.5) * 0.4;
  };
}

function paintShore(picture, kind, x, y) {
  // The front of the dock, and its shadow on the water
  for (let up = 1; up <= 12; up++) {
    if (kind(x, y - up) !== '=') continue;
    const post = x % 48 < 7;
    if (up <= 5 || post) {
      const colours = COLOURS['='];
      picture.set(x, y, colours[up === 1 ? 2 : post && x % 48 < 3 ? 2 : post ? 1 : 0]);
    } else picture.set(x, y, [16, 60, 110], 120);
    return;
  }
  let far = 99;
  for (let r = 1; r <= 20 && far === 99; r++) {
    for (let a = 0; a < 12; a++) {
      const k = kind(
        Math.round(x + Math.cos((a * Math.PI) / 6) * r),
        Math.round(y + Math.sin((a * Math.PI) / 6) * r),
      );
      if (k !== '~' && k !== '=') {
        far = r;
        break;
      }
    }
  }
  const wave = noise(x * 0.09, y * 0.09, 3) * 5;
  if (far < 2.4 || Math.abs(far - 6 - wave * 0.7) < 0.9) picture.set(x, y, FOAM, 235);
  else if (far < 20) {
    const depth = 1 - smooth(5, 21, far + wave * 0.6) + BAYER[(y % 4) * 4 + (x % 4)] * 0.4;
    if (depth > 0.3) picture.set(x, y, SHALLOW, depth > 0.72 ? 120 : 64);
  }
}

function dropShadow(shade, width, height, cx, cy, rx, ry) {
  for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(height, cy + ry); y++) {
    for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(width, cx + rx); x++) {
      const far = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (far < 1) shade[y * width + x] = Math.max(shade[y * width + x], 1.25 * (1 - far ** 3));
    }
  }
}

/** Blades, clover, petals, shells and pebbles. */
function sprinkle(picture, kind, width, height) {
  const random = seeded(77);
  const put = (x, y, hex) => {
    if (picture.alpha(x, y) === 255) picture.set(x, y, rgb(hex));
  };
  for (let i = 0; i < (width * height) / 260; i++) {
    const [x, y] = [Math.floor(random() * width), Math.floor(random() * height)];
    const here = kind(x, y);
    const roll = random();
    if (here === '.' || here === ',') {
      if (kind(x, y + 4) !== here || kind(x - 4, y) !== here || kind(x + 4, y) !== here) continue;
      if (roll < 0.62) {
        const [dark, light] = here === '.' ? ['#2f7a48', '#a4dc74'] : ['#4c9a48', '#dcf490'];
        put(x, y, light);
        put(x, y + 1, dark);
        put(x + 1, y + 1, light);
        put(x + 2, y, light);
        put(x + 2, y + 1, dark);
      } else if (roll < (here === ',' ? 1 : 0.72)) {
        const petal = ['#ffffff', '#ffd0dc', '#fff08c', '#c8d8ff'][Math.floor(random() * 4)];
        for (const [dx, dy] of [
          [0, -1],
          [-1, 0],
          [1, 0],
          [0, 1],
        ])
          put(x + dx, y + dy, petal);
        put(x, y, '#f0a030');
      }
    } else if (here === 's' && roll < 0.22) {
      put(x, y, '#fffaf0');
      put(x + 1, y, roll < 0.1 ? '#ffb4a4' : '#e8d8c8');
      put(x, y + 1, '#b48a68');
    }
  }
}

/** Water that can be laid side by side. Its waves are sums of whole turns, so it has no seams. */
export function paintWater(size = 128) {
  const colours = ramp('1c5ca8 2474bc 2c90cc 40acd8 74d0e4 c4f4f0');
  const picture = new Picture(size, size);
  const turn = (Math.PI * 2) / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [u, v] = [x * turn, y * turn];
      const bend =
        Math.sin(u * 2 + Math.sin(v * 3) * 1.2) + Math.cos(v * 4 + Math.sin(u * 3) * 1.4);
      const net = Math.abs(Math.sin(u * 3 + bend) + Math.sin(v * 5 - bend * 0.8 + u));
      const crest = net < 0.09 ? 0.42 : net < 0.2 ? 0.18 : 0;
      const tone = 0.3 + 0.07 * bend + crest;
      const at = Math.floor(tone * colours.length + BAYER[(y % 4) * 4 + (x % 4)] * 0.6);
      picture.set(x, y, colours[Math.min(colours.length - 1, Math.max(0, at))]);
    }
  }
  return picture;
}
