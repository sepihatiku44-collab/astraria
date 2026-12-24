import { describe, expect, it } from 'vitest';
import { spriteAssetSchema } from './assets';
import { mapDefinitionSchema, type MapDefinition } from './map';

const map: MapDefinition = {
  id: 'test-map',
  version: 1,
  name: 'Test',
  ambienceId: 'wind',
  tileSize: 32,
  ground: ['~~~', '.#.', 's,='],
  spawn: { x: 48, y: 48 },
  props: [],
  npcs: [],
  portals: [],
  monsterGroups: [],
};
const messages = (value: unknown) =>
  mapDefinitionSchema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe('mapDefinitionSchema', () => {
  it('accepts a valid map', () => expect(messages(map)).toEqual([]));

  it('rejects rows of different length', () =>
    expect(messages({ ...map, ground: ['...', '..'], spawn: { x: 1, y: 1 } })).toContain(
      'all rows of the ground must be equally long',
    ));

  it('rejects a kind of ground that nobody knows', () =>
    expect(messages({ ...map, ground: ['..x'] })).not.toEqual([]));

  it('rejects things outside of the map', () =>
    expect(messages({ ...map, props: [{ propId: 'tree', x: 97, y: 0 }] })).toContain(
      'something stands outside of the map',
    ));
});

it('spriteAssetSchema needs a frame rate for animations', () => {
  const sprite = { id: 'bird', frames: 2, frameRate: null, pivot: { x: 0.5, y: 1 } };
  expect(spriteAssetSchema.safeParse(sprite).success).toBe(false);
  expect(spriteAssetSchema.safeParse({ ...sprite, frameRate: 6 }).success).toBe(true);
});
