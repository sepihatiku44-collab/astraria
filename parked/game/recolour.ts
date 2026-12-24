import { swatches, type Swatch } from '@aetheria/content';
import type { Appearance, AppearancePart } from '@aetheria/shared';

type Colour = readonly number[];
interface Paint {
  first: number;
  /** The tones from dark to light. Hair, skin and cloth have the line around them at the end. */
  colours: readonly Colour[];
}

/** What scripts/build-heroes.mjs writes. */
export interface PaintList {
  paints: Record<string, Paint | undefined>;
  heroes: Record<string, Record<AppearancePart, string> | undefined>;
}

export interface Change {
  from: Colour;
  to: Colour;
}

const parse = (hex: string): Colour => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** The same formulas as in assets-source/render/paint.mjs and assets-source/heroes/materials.mjs. */
const outlineOf = (colour: Colour) =>
  [40, 20, 46].map((dark, i) => (colour[i] ?? 0) * 0.42 + dark * 0.58);
const irisOf = ([r = 0, g = 0, b = 0]: Colour) => [r * 0.55, g * 0.55, b * 0.62];

function newColours(part: AppearancePart, { ramp }: Swatch): Colour[] {
  const colours = ramp.map(parse);
  const [first] = colours;
  if (!first) return [];
  return part === 'eyes' ? [irisOf(first), first] : [...colours, outlineOf(first)];
}

/** Which marks of this hero get another colour. Empty for the original look. */
export function changesFor(
  classId: string,
  look: Appearance,
  { paints, heroes }: PaintList,
): Map<number, Change> {
  const changes = new Map<number, Change>();
  const hero = heroes[classId];
  if (!hero) return changes;
  for (const part of Object.keys(hero) as AppearancePart[]) {
    const paint = paints[hero[part]];
    const swatch = swatches[part].find(({ id }) => id === look[part]);
    if (!paint || !swatch) continue;
    newColours(part, swatch).forEach((to, index) => {
      const from = paint.colours[index];
      if (from) changes.set(paint.first + index, { from, to });
    });
  }
  return changes;
}

/**
 * Changes the marked pixels. A pixel can be darker than its mark says, because something throws a
 * shadow on it. The new colour gets the same shadow.
 */
export function recolour(
  pixels: Uint8ClampedArray,
  marks: Uint8ClampedArray,
  changes: ReadonlyMap<number, Change>,
) {
  for (let at = 0; at < pixels.length; at += 4) {
    const change = changes.get(marks[at] ?? 0);
    if (!change || pixels[at + 3] === 0) continue;
    for (let c = 0; c < 3; c++) {
      const from = change.from[c] ?? 0;
      const shadow = from > 0 ? Math.min(1, (pixels[at + c] ?? 0) / from) : 1;
      pixels[at + c] = (change.to[c] ?? 0) * shadow;
    }
  }
}
