import { sunleafMeadow, sunleafMeadowAssets } from '@astraria/content';
import { expect, it } from 'vitest';
import { buildTerrain } from './terrain';

const tiles = buildTerrain({
  ...sunleafMeadow,
  width: 320,
  height: 128,
  solids: [
    { x: 0, y: 80, width: 160, height: 48 },
    { x: 160, y: 48, width: 160, height: 80 },
  ],
  oneWayPlatforms: [{ x: 32, y: 16, width: 64, height: 16 }],
});
const at = (x: number, y: number) =>
  tiles.filter((tile) => tile.x === x && tile.y === y).map(({ assetId }) => assetId);

it('puts grass only where the ground is open above', () => {
  expect(at(0, 80)[0]).toMatch(/^ground-top/);
  expect(at(0, 96)[0]).toMatch(/^ground-fill/);
  expect(at(0, 112)).toEqual(['ground-deep']);
  expect(at(160, 48)[0]).toMatch(/^ground-top/);
});

it('closes the open side of a step, but not the ends of the map', () => {
  expect(at(160, 48)[1]).toBe('ground-corner-left');
  expect(at(160, 64)[1]).toBe('ground-edge-left');
  expect(at(160, 80)).toHaveLength(1);
  expect(at(0, 80)).toHaveLength(1);
  expect(at(304, 48)).toHaveLength(1);
});

it('gives platforms two ends', () => {
  expect([at(32, 16), at(48, 16), at(80, 16)].flat()).toEqual([
    'platform-left',
    'platform-mid',
    'platform-right',
  ]);
});

it('only uses pictures from the manifest', () => {
  const known = new Set(sunleafMeadowAssets.sprites.map(({ id }) => id));
  const all = [...tiles, ...buildTerrain(sunleafMeadow)];
  expect(all.filter(({ assetId }) => !known.has(assetId))).toEqual([]);
});
