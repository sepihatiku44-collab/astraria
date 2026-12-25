import { LOOKS, startContent } from '@aetheria/content';
import { heroOf } from '@aetheria/game-rules';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodePng } from '../../assets-source/render/picture.mjs';
import { dye, dyeKey } from '../../apps/web/src/game/dyes';

const look = heroOf(startContent, 'squire').look;
const pixelsOf = (file: string) =>
  new Uint8ClampedArray(
    decodePng(
      readFileSync(new URL(`../../apps/web/src/assets/atlases/${file}.png`, import.meta.url)),
    ).data,
  );
/** How many visible pixels are different, and how many there are. */
function compare(before: Uint8ClampedArray, after: Uint8ClampedArray) {
  let [visible, changed] = [0, 0];
  for (let at = 0; at < before.length; at += 4) {
    if (before[at + 3] !== 255) continue;
    visible++;
    if ([0, 1, 2].some((i) => before[at + i] !== after[at + i])) changed++;
  }
  return { visible, changed };
}

it.each(LOOKS.hair.map(({ id }) => id))('every pixel of %s takes the new colour', (id) => {
  const before = pixelsOf(`gear/${id}`);
  const after = before.slice();
  dye(after, 'hair', { ...look, hairColour: 'sky' });
  const { visible, changed } = compare(before, after);
  expect(visible).toBeGreaterThan(10_000);
  expect(changed).toBe(visible);
});

it('the eyes stay when the skin changes, and nothing changes in the first colours', () => {
  const before = pixelsOf('gear/face-calm');
  const same = before.slice();
  dye(same, 'face', look);
  expect(compare(before, same).changed).toBe(0);
  const skin = before.slice();
  dye(skin, 'face', { ...look, skin: 'ebony' });
  const { visible, changed } = compare(before, skin);
  expect(changed).toBeGreaterThan(visible * 0.4);
  expect(changed).toBeLessThan(visible);
});

it('the same colours share one picture', () => {
  expect(dyeKey('body', look)).toBeNull();
  expect(dyeKey('body', { ...look, eyes: 'rose' })).toBeNull();
  expect(dyeKey('body', { ...look, skin: 'umber' })).toBe('umber');
  expect(dyeKey('hair', { ...look, hairColour: 'mint' })).toBe('mint');
});
