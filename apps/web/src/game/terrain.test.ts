import { foundationAssets, foundationTestMap } from '@astraria/content';
import { expect, it } from 'vitest';
import { buildTerrain } from './terrain';

const tiles = buildTerrain(foundationTestMap);
const at = (x: number, y: number) => tiles.find((tile) => tile.x === x && tile.y === y)?.assetId;

it('puts grass only where the ground is open above', () => {
  expect(at(0, 448)).toMatch(/^ground-top/);
  expect(at(0, 464)).toMatch(/^ground-fill/);
  expect(at(1200, 416)).toMatch(/^ground-top/);
  expect(at(1200, 448)).toMatch(/^ground-fill/); // covered by the step
  expect(at(0, 496)).toBe('ground-deep');
});

it('gives platforms two ends', () => {
  expect([at(304, 384), at(320, 384), at(368, 384)]).toEqual([
    'platform-left',
    'platform-mid',
    'platform-right',
  ]);
});

it('only uses pictures from the manifest', () => {
  const known = new Set(foundationAssets.sprites.map(({ id }) => id));
  expect(tiles.filter(({ assetId }) => !known.has(assetId))).toEqual([]);
});
