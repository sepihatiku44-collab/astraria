import { LOOKS, optionOf } from '@aetheria/content';
import type { Appearance, AppearancePart } from '@aetheria/shared';

type Colour = readonly [number, number, number];
type Dye = Extract<AppearancePart, 'hairColour' | 'skin' | 'eyes'>;

/** Which colours are in the pictures of each part of the figure. */
const DYES: Record<'body' | 'face' | 'hair', readonly Dye[]> = {
  body: ['skin'],
  face: ['skin', 'eyes', 'hairColour'], // the brows have the colour of the hair
  hair: ['hairColour'],
};
export type FigurePart = keyof typeof DYES;

const parse = (hex: string): Colour => {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
};
const times = (a: Colour, b: Colour): Colour => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

/** The same numbers as in assets-source/render/paint.mjs and assets-source/hero. */
const OUTLINE = 0.34;
const outlineOf = (colour: Colour): Colour => {
  const at = (i: 0 | 1 | 2, dark: number) => colour[i] * OUTLINE + dark * (1 - OUTLINE);
  return [at(0, 40), at(1, 20), at(2, 46)];
};
const IRIS = 0.62;
/** What lies below something is this much darker, and the shadows of two things add up. */
const SHADOWS: readonly Colour[] = (() => {
  const cold = (amount: number): Colour => [amount, amount * 0.97, amount * 1.12];
  const [below, beside] = [cold(0.58), cold(0.74)];
  const once: Colour[] = [[1, 1, 1], below, beside];
  const all = [...once];
  for (let i = 0; i < 2; i++) all.push(...all.flatMap((a) => [times(a, below), times(a, beside)]));
  return all;
})();

/** All tones that the pictures can have for a dye. */
function tonesOf(dye: Dye, ramp: readonly string[]): Colour[] {
  const colours = ramp.map(parse);
  const [first] = colours;
  if (!first) return [];
  if (dye === 'eyes') return [first, times(first, [IRIS, IRIS, IRIS])];
  return [...colours, outlineOf(first)];
}

/** Pictures round their colours several times, so nothing fits exactly. */
const NEAR = 3;

interface Swap {
  from: Colour;
  to: Colour;
}

function swapsFor(part: FigurePart, look: Appearance): Swap[] {
  return DYES[part].flatMap((dye) => {
    const base = LOOKS[dye][0]?.ramp;
    const wanted = optionOf(dye, look[dye])?.ramp;
    if (!base || !wanted || base === wanted) return [];
    const to = tonesOf(dye, wanted);
    return tonesOf(dye, base).flatMap((from, i) =>
      SHADOWS.map((shadow) => ({
        from: times(from, shadow),
        to: times(to[i] ?? from, shadow),
      })),
    );
  });
}

/** What a dyed picture is called. The same colours share one. null = as it was drawn. */
export function dyeKey(part: FigurePart, look: Appearance): string | null {
  const names = DYES[part].map((dye) => look[dye]);
  const plain = DYES[part].every((dye) => look[dye] === LOOKS[dye][0]?.id);
  return plain ? null : names.join('+');
}

/** Changes hair, skin and eyes. Everything that has none of their colours stays. */
export function dye(pixels: Uint8ClampedArray, part: FigurePart, look: Appearance) {
  const swaps = swapsFor(part, look);
  if (swaps.length === 0) return;
  /** There are only some hundred colours in a picture. */
  const known = new Map<number, Colour | null>();
  const find = (r: number, g: number, b: number): Colour | null => {
    let best: Colour | null = null;
    let nearest = NEAR + 0.01;
    for (const { from, to } of swaps) {
      const far = Math.max(Math.abs(from[0] - r), Math.abs(from[1] - g), Math.abs(from[2] - b));
      if (far >= nearest) continue;
      nearest = far;
      best = to;
    }
    return best;
  };
  for (let at = 0; at < pixels.length; at += 4) {
    if (pixels[at + 3] !== 255) continue;
    const [r = 0, g = 0, b = 0] = pixels.subarray(at, at + 3);
    const key = (r << 16) | (g << 8) | b;
    let to = known.get(key);
    if (to === undefined) known.set(key, (to = find(r, g, b)));
    if (to) pixels.set(to, at);
  }
}
