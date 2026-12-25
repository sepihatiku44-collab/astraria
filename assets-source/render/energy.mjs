// Light, fire and lightning: every pixel gets an amount of energy, and a colour ramp turns it into
// pixel art. The game adds these pictures to what is behind them, so dark means see-through.
import { Picture } from './picture.mjs';
import { rgb } from './paint.mjs';

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

const colours = (text) => text.split(' ').map((hex) => rgb(`#${hex}`));
export const ELEMENTS = {
  /** Light of the wells: sea-green outside, gold and white inside. */
  lumen: colours('08304a 0c6484 14a8b4 48e0c8 b4fcc8 fff6a8 ffffff'),
  storm: colours('081040 12308c 1f62e0 4aa8ff a4e0ff f0fcff ffffff'),
  gold: colours('361604 7c4208 c87c14 f8b838 ffe684 fffbdc ffffff'),
  fire: colours('2a0612 7a1414 cc3a14 ff7a1c ffb83c fff09a ffffff'),
  frost: colours('081c48 10488c 2288c8 5cc8ee aef0fc effeff ffffff'),
  arcane: colours('180644 400c8c 7424d4 a85cf8 d8a4ff f8e8ff ffffff'),
  petal: colours('380630 80185c d02c88 fc589c ff92c4 ffd2ea ffffff'),
  wind: colours('04281c 0c5c38 18a858 4ce47c a4fc9c f2ffdc ffffff'),
  /** Feathers in the first light: never dark, so they also show on pale stone. */
  dawn: colours('8c5a34 d89a4c f6c878 ffe6b4 fff6e2 ffffff ffffff'),
  /** The edge of a quick blade: deep blue outside, so it also shows on pale stone. */
  sky: colours('0c2060 1c48a0 2c84d8 58bcf4 a4e8ff ecfcff ffffff'),
  fang: colours('48081c 98142c e03828 ff6c2c ffa850 ffe08c fffbe4'),
  /** The minute after sunset. It is laid over things, not added, so its dark parts stay dark. */
  gloom: colours('160a30 321660 5c2c9c 9450d4 cc88f8 f4ccff ffffff'),
  /** Breath of the Stillfists: a deep green edge, and a pale heart. */
  jade: colours('04302c 0a5c4c 12947a 3ccca0 98f0c4 ecffe0 ffffff'),
  /** Starlight on the blue of the night, with warm hearts. */
  astral: colours('0a0a44 22208c 464cdc 7698ff b8d0ff fff2c8 ffffff'),
  /** The hour before the sun: lilac, rose, and then white. */
  pearl: colours('4c3470 9068b0 d8a0d0 ffd0cc fff0d4 ffffff ffffff'),
  /** Water out of a deep well: nearly black at the edge, so it shows on grass and on stone. */
  brook: colours('062038 0c4870 1c86b4 48c4dc 9cf0e8 f0fffa ffffff'),
  /** Young leaves with the sun behind them. */
  meadow: colours('12300c 28641a 5ca42c 9cdc4c d8f890 fcffe0 ffffff'),
  bloom: colours('420c28 98284e e84c74 ff8088 ffb890 ffe6b4 fffdf0'),
};

/** Random numbers that are the same in every build. */
export function seeded(seed) {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
}

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
/** Soft random clouds, 0 to 1. z can be the time. */
export function noise(x, y, z = 0) {
  const [x0, y0, z0] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - x0, y - y0, z - z0].map((t) => t * t * (3 - 2 * t));
  const at = (dx, dy, dz) => hash(x0 + dx, y0 + dy, z0 + dz);
  const layer = (dz) =>
    lerp(lerp(at(0, 0, dz), at(1, 0, dz), u), lerp(at(0, 1, dz), at(1, 1, dz), u), v);
  return lerp(layer(0), layer(1), w);
}
export const clouds = (x, y, z = 0) =>
  (noise(x, y, z) * 4 +
    noise(x * 2.1 + 9, y * 2.1, z * 1.6) * 2 +
    noise(x * 4.3, y * 4.3 + 5, z * 2.3)) /
  7;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (n) => (n + 0.5) / 16 - 0.5,
);

export class Energy {
  /** x and y in the functions below count from originX, originY. */
  constructor(width, height, originX = width / 2, originY = height / 2) {
    Object.assign(this, { width, height, originX, originY });
    this.values = new Float32Array(width * height);
  }

  /** Adds amount(x, y) to every pixel. */
  add(amount) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const value = amount(x + 0.5 - this.originX, y + 0.5 - this.originY);
        if (value) this.values[y * this.width + x] += value;
      }
    }
    return this;
  }

  /** Changes what is there: change(value, x, y). */
  shape(change) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const at = y * this.width + x;
        this.values[at] = change(this.values[at], x + 0.5 - this.originX, y + 0.5 - this.originY);
      }
    }
    return this;
  }

  /** A glowing line. width = radius of the bright core, glow = how far the light reaches. */
  line(points, width, { glow = width * 3, power = 1, taper = false } = {}) {
    const reach = width + glow * 2.4;
    points.slice(1).forEach((b, i) => {
      const a = points[i];
      const thin = taper ? 1 - (i / (points.length - 1)) * 0.8 : 1;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const long = dx * dx + dy * dy || 1e-6;
      const from = (v0, v1, origin, size) => [
        Math.max(0, Math.floor(Math.min(v0, v1) - reach + origin)),
        Math.min(size - 1, Math.ceil(Math.max(v0, v1) + reach + origin)),
      ];
      const [left, right] = from(a[0], b[0], this.originX, this.width);
      const [top, bottom] = from(a[1], b[1], this.originY, this.height);
      for (let py = top; py <= bottom; py++) {
        for (let px = left; px <= right; px++) {
          const [x, y] = [px + 0.5 - this.originX, py + 0.5 - this.originY];
          const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / long);
          const far = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
          const core = clamp(1.4 - far / (width * thin));
          const light = 0.42 * thin * Math.exp(-far / glow);
          const at = py * this.width + px;
          // The brightest part wins, so joints are not brighter than the rest
          this.values[at] = Math.max(this.values[at], (core + light) * power);
        }
      }
    });
    return this;
  }

  /** element: the name of a ramp, or a list of colours from dark to light. */
  toPicture(element, { dither = 0.8, cut = 0.11 } = {}) {
    const ramp = Array.isArray(element) ? element : ELEMENTS[element];
    const picture = new Picture(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        // Light saturates slowly, so colours stay strong and white stays rare
        const value = 1 - Math.exp(-1.55 * this.values[y * this.width + x]);
        const tone = value * ramp.length + BAYER[(y % 4) * 4 + (x % 4)] * dither;
        if (tone < cut * ramp.length) continue;
        picture.set(x, y, ramp[clamp(Math.floor(tone), 0, ramp.length - 1)]);
      }
    }
    return picture;
  }
}

/** A jagged path between two points. rough = how far it leaves the straight line. */
export function jagged(a, b, rough, random, depth = 5) {
  let points = [a, b];
  for (let round = 0; round < depth; round++) {
    points = points.flatMap((p, i) => {
      const q = points[i + 1];
      if (!q) return [p];
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const push = (random() - 0.5) * rough;
      return [p, [(p[0] + q[0]) / 2 - dy * push, (p[1] + q[1]) / 2 + dx * push]];
    });
  }
  return points;
}
