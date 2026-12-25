// What makes a skill feel heavy: the blow itself, and what it leaves behind. The order is always the
// same: a sign, a very short blow, the body of the skill, and then smoke that takes its time.
// These ideas come from the craft guide of the effekseer-vfx skill (see docs/asset-pipeline.md).
import { clamp, clouds, Energy, ELEMENTS, lerp, noise, seeded, smooth } from '../render/energy.mjs';
import { rgb } from '../render/paint.mjs';
import { MIDDLE } from './index.mjs';

const TAU = Math.PI * 2;
const gauss = (v, wide) => Math.exp(-((v / wide) ** 2));
const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));

/** Light, and the smoke that it turns into. */
export const TONES = {
  ember: ['fire', '30242c 54444c 806c70 b09c98 dcd0c4 f4ece0'],
  sun: ['gold', '4c3828 745840 a08060 c8a884 e8d4b0 fcf0d8'],
  sea: ['sky', '24384c 40607c 6890a8 9cbccc cce4ec f4fcff'],
  leaf: ['jade', '1c4034 3c6850 68987c a0c4a0 d4ecc8 f8fff0'],
  dusk: ['arcane', '2c1c40 4c3464 745890 a48cb8 d4c4e0 f8f0ff'],
  rose: ['petal', '5c3048 88506c b47c8c dcacb0 f4d8d0 fff4ec'],
  night: ['astral', '1c2048 343c70 5c68a0 949ccc ccd4f0 f8f8ff'],
};
const mixed = ([element, smoke], t) => {
  const hot = ELEMENTS[element];
  const cold = smoke.split(' ').map((hex) => rgb(`#${hex}`));
  return cold.map((colour, i) => {
    const light = hot[Math.min(hot.length - 1, i + 1)];
    return colour.map((value, k) => Math.round(lerp(light[k], value, t)));
  });
};

/** Glowing smoke that rolls up, cools down and is torn apart. It loses its edge, not only its colour. */
const smoke = (tone, { size = 84, count = 13, seed = 3 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(size, size, size / 2, size * 0.66);
    const open = 1 - (1 - t) ** 2.4;
    const random = seeded(seed);
    const puffs = Array.from({ length: 9 }, (_, n) => {
      const a = (n / 9) * TAU + random();
      const far = size * lerp(0.08, 0.31, open) * (0.7 + random() * 0.5);
      return [
        Math.cos(a) * far * 1.15,
        Math.sin(a) * far * 0.66 - t * size * (0.12 + random() * 0.16),
        size * lerp(0.13, 0.19, open) * (0.7 + random() * 0.55),
      ];
    });
    const gone = smooth(0.25, 1, t);
    energy.add((x, y) => {
      let body = 0;
      let lit = 0;
      for (const [px, py, r] of puffs) {
        const inside = 1 - Math.hypot(x - px, y - py) / r;
        if (inside <= 0) continue;
        body = Math.max(body, inside);
        lit = Math.max(lit, clamp((py - y + (px - x) * 0.5) / r + 0.55) * inside ** 0.35);
      }
      if (!body) return 0;
      const torn = clouds(x * 0.085 + seed * 3, y * 0.085 + t * 1.5, t * 1.3);
      if (body + torn * 1.1 < 0.5 + gone * 1.02) return 0;
      return 0.24 + lit * lerp(1.25, 0.6, t) + 0.24 * torn;
    });
    return energy.toPicture(mixed(TONES[tone], smooth(0, 0.42, t)), { dither: 0.5 });
  });

/** The blow: a white star with long points and an edge as dark as ink. It lives for three pictures. */
const contact = (tone, { size = 116, seed = 4 } = {}) => {
  const random = seeded(seed);
  const points = Array.from({ length: 11 }, (_, n) => ({
    a: (n / 11) * TAU + (random() - 0.5) * 0.36,
    long: (n % 3 === 0 ? 0.47 : 0.24) + random() * 0.05,
    wide: 0.1 + random() * 0.08,
  }));
  const [element] = TONES[tone];
  const ink = [rgb('#140c20'), ...ELEMENTS[element].slice(1)];
  return [0.72, 1, 0.94].map((grown, i) => {
    const energy = new Energy(size, size);
    energy.add((x, y) => {
      const far = Math.hypot(x, y);
      const angle = Math.atan2(y, x);
      let reach = size * 0.09;
      for (const { a, long, wide } of points) {
        const off = Math.abs(((angle - a + Math.PI * 3) % TAU) - Math.PI);
        if (off < wide * 2) reach = Math.max(reach, size * long * (1 - (off / (wide * 2)) ** 0.55));
      }
      const inside = reach * grown - far;
      if (inside < -2.4) return 0;
      // A thin dark edge, then colour, then white. At the end only the edge is left
      if (i === 2 && far < size * 0.17) return 0;
      if (inside < 0) return 0.13;
      return inside < 2 ? 0.75 : i === 2 ? 0.9 : 3.4;
    });
    return energy.toPicture(ink, { dither: 0 });
  });
};

/** One long thin cut through the air. way: 1 = down to the right, -1 = up to the right. */
const slice = (tone, way, { width = 268, height = 116, count = 6 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height);
    const lean = Math.atan2(height * 0.78 * way, width * 0.94);
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
    const half = Math.hypot(width * 0.94, height * 0.78) / 2;
    const [from, to] = [lerp(-1, 1, smooth(0.35, 1, t)), lerp(-0.35, 1, smooth(0, 0.3, t))];
    energy.add((x, y) => {
      const u = (x * cos + y * sin) / half;
      if (u < from || u > to || Math.abs(u) > 1) return 0;
      const v = Math.abs(y * cos - x * sin);
      const thick = 3.4 * (1 - u * u) * (1 - t * 0.5) + 0.35;
      return v < thick ? 2.6 : v < thick + 1.6 ? 0.42 : 0.3 * Math.exp(-(v - thick) / 3) * (1 - t);
    });
    return energy.toPicture(TONES[tone][0], { dither: 0.3 });
  });

/** The ground still glows where it was hit, and then cools down. */
const scorch = (tone, { width = 176, height = 104, count = 12, seed = 6 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height);
    const gone = smooth(0.3, 1, t);
    energy.add((px, py) => {
      const [x, y] = [px / (width * 0.47), py / (height * 0.47)];
      const far = Math.hypot(x, y);
      const angle = Math.atan2(y, x);
      const edge = 0.62 + 0.36 * noise(Math.cos(angle) * 3 + 9, Math.sin(angle) * 3 + 9, seed);
      if (far > edge) return 0;
      const grain = clouds(x * 5 + 20, y * 5 + 20, seed);
      // Loose at the edge, so the ground shows through
      if (grain * 0.9 + (edge - far) * 0.75 < 0.42 + gone * 0.75) return 0;
      // Glowing veins between dark crusts
      const bent = angle + (noise(x * 4 + 40, y * 4 + 40, seed) - 0.5) * 1.5;
      const vein = gauss(Math.sin(bent * 3.5), 0.1 + far * 0.1);
      return 0.14 + grain * 0.1 + vein * 1.5 * (1 - smooth(0, 0.75, t)) * (1 - far / edge) ** 0.4;
    });
    const hot = ELEMENTS[TONES[tone][0]];
    const crust = ['#2a2230', '#443840'].map((hex) => rgb(hex));
    return energy.toPicture([...crust, hot[2], hot[3], hot[4], hot[5]], { dither: 1 });
  });

/** A splinter of the ground that turns while it flies. */
const chip = (seed) =>
  Array.from({ length: 6 }, (_, i) => {
    const energy = new Energy(9, 9);
    const a = (i / 6) * Math.PI + seed;
    energy.add((x, y) => {
      const [u, v] = [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
      const inside = 1 - Math.abs(u) / 3.8 - Math.abs(v) / 2.3;
      return inside < 0 ? 0 : 0.25 + (v < 0 ? 0.9 : 0.12);
    });
    const colours = '3c2c30 5c4844 88705c b89c7c e0ccA4 f8ecd0'.toLowerCase().split(' ');
    return energy.toPicture(
      colours.map((hex) => rgb(`#${hex}`)),
      { dither: 0 },
    );
  });

export const buildFinishVfx = () => ({
  ...Object.fromEntries(
    Object.keys(TONES).flatMap((tone) => [
      [`smoke-${tone}`, [smoke(tone), 15, [0.5, 0.66]]],
      [`contact-${tone}`, [contact(tone), 30, MIDDLE]],
      [`slice-${tone}-down`, [slice(tone, 1), 26, MIDDLE]],
      [`slice-${tone}-up`, [slice(tone, -1), 26, MIDDLE]],
      [`scorch-${tone}`, [scorch(tone), 8, MIDDLE]],
    ]),
  ),
  'chip-0': [chip(0), 12, MIDDLE],
  'chip-1': [chip(1.3), 12, MIDDLE],
});
