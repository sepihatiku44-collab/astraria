import { readdirSync, readFileSync } from 'node:fs';
import { assetManifestSchema, mapDefinitionSchema } from '@astraria/shared';
import { foundationAssets, foundationTestMap } from '@astraria/content';
import { describe, expect, it } from 'vitest';

const ASSET_FOLDER = 'apps/web/src/assets';
type Atlas = { frames: Record<string, { frame: { w: number; h: number } }> };

// Add every new map and manifest here
const maps = [foundationTestMap];
const manifests = [foundationAssets];

describe.each(maps)('map $mapId', (map) => {
  it('is valid', () => expect(mapDefinitionSchema.safeParse(map).error).toBeUndefined());

  it('only has terrain that fits the tile grid', () => {
    for (const box of [...map.solids, ...map.oneWayPlatforms]) {
      expect([box.x, box.y, box.width, box.height].map((n) => n % map.tileSize)).toEqual([
        0, 0, 0, 0,
      ]);
    }
  });

  it('only uses background pictures that exist', () => {
    const known = new Set(manifests.flatMap(({ sprites }) => sprites.map(({ id }) => id)));
    expect(map.backgroundLayers.filter(({ assetId }) => !known.has(assetId))).toEqual([]);
  });
});

describe.each(manifests)('art $id', (manifest) => {
  const atlas = JSON.parse(readFileSync(`${ASSET_FOLDER}/${manifest.id}.json`, 'utf8')) as Atlas;

  it('is valid', () => expect(assetManifestSchema.safeParse(manifest).error).toBeUndefined());

  it('matches the atlas exactly', () => {
    const inManifest = Object.fromEntries(
      manifest.sprites.flatMap(({ frames, width, height }) =>
        frames.map((frame) => [frame, `${width}x${height}`]),
      ),
    );
    const inAtlas = Object.fromEntries(
      Object.entries(atlas.frames).map(([name, { frame }]) => [name, `${frame.w}x${frame.h}`]),
    );
    expect(inManifest).toEqual(inAtlas);
  });
});

it('every atlas has a manifest, so no picture has an unknown license', () => {
  const pictures = readdirSync(ASSET_FOLDER).filter((name) => /\.(png|webp|jpe?g|gif)$/.test(name));
  expect(pictures.sort()).toEqual(manifests.map(({ id }) => `${id}.png`).sort());
});
