import { readdirSync, readFileSync } from 'node:fs';
import {
  assetManifestSchema,
  classDefinitionSchema,
  enemyDefinitionSchema,
  hitboxDefinitionSchema,
  mapDefinitionSchema,
  skillDefinitionSchema,
} from '@astraria/shared';
import {
  actorAssets,
  cleave,
  hitboxes,
  mossling,
  sunleafMeadow,
  heroAssets,
  sunleafMeadowAssets,
  warrior,
} from '@astraria/content';
import { describe, expect, it } from 'vitest';

const ASSET_FOLDER = 'apps/web/src/assets';
type Atlas = { frames: Record<string, { frame: { w: number; h: number } }> };

// Add every new piece of content here
const maps = [sunleafMeadow];
const manifests = [sunleafMeadowAssets, actorAssets, heroAssets];
const classes = [warrior];
const skills = [cleave];
const enemies = [mossling];

const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);
const mapPictures = ids(sunleafMeadowAssets.sprites);
const actorPictures = ids(actorAssets.sprites);

describe.each(maps)('map $mapId', (map) => {
  it('is valid', () => expect(mapDefinitionSchema.safeParse(map).error).toBeUndefined());

  it('only has terrain that fits the tile grid', () => {
    for (const box of [...map.solids, ...map.oneWayPlatforms]) {
      expect([box.x, box.y, box.width, box.height].map((n) => n % map.tileSize)).toEqual([
        0, 0, 0, 0,
      ]);
    }
  });

  it('only uses pictures and enemies that exist', () => {
    for (const { assetId } of [...map.backgroundLayers, ...map.decorations]) {
      expect(mapPictures).toContain(assetId);
    }
    for (const { enemyId } of map.enemySpawnGroups) expect(ids(enemies)).toContain(enemyId);
  });
});

describe('combat data', () => {
  it('is valid', () => {
    const errors = [
      ...hitboxes.map((item) => hitboxDefinitionSchema.safeParse(item).error),
      ...classes.map((item) => classDefinitionSchema.safeParse(item).error),
      ...skills.map((item) => skillDefinitionSchema.safeParse(item).error),
      ...enemies.map((item) => enemyDefinitionSchema.safeParse(item).error),
    ];
    expect(errors.filter(Boolean)).toEqual([]);
  });

  it('uses every ID only once', () => {
    for (const list of [hitboxes, classes, skills, enemies]) {
      expect(new Set(ids(list)).size).toBe(list.length);
    }
  });

  it('only points to hitboxes, skills, classes and pictures that exist', () => {
    for (const { skillIds } of classes) {
      for (const id of skillIds) expect(ids(skills)).toContain(id);
    }
    for (const { classId } of skills) expect(ids(classes)).toContain(classId);
    for (const { attack } of enemies) expect(ids(hitboxes)).toContain(attack.hitboxId);
    for (const attack of [...classes.flatMap(({ combo }) => combo), ...skills]) {
      expect(ids(hitboxes)).toContain(attack.hitboxId);
      expect(actorPictures).toContain(attack.animationId);
      expect(actorPictures).toContain(attack.vfxId);
    }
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
