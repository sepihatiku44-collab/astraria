import { describe, expect, it } from 'vitest';
import { spriteAssetSchema } from './assets';
import { mapDefinitionSchema, type MapDefinition } from './map';
import { skillDefinitionSchema } from './skill';

const map: MapDefinition = {
  mapId: 'test-map',
  version: 1,
  name: 'Test',
  tileSize: 16,
  width: 320,
  height: 160,
  maxPlayers: 20,
  musicCue: null,
  ambienceCue: null,
  tilesets: { ground: 'ground', platform: 'platform' },
  backgroundLayers: [],
  decorations: [],
  solids: [{ x: 0, y: 144, width: 320, height: 16 }],
  oneWayPlatforms: [],
  spawnPoints: [{ id: 'start', x: 16, y: 144 }],
  portals: [],
  safeZones: [],
  enemySpawnGroups: [],
  npcs: [],
  interactables: [],
};
const messages = (value: unknown) =>
  mapDefinitionSchema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

describe('mapDefinitionSchema', () => {
  it('accepts a valid map', () => expect(messages(map)).toEqual([]));

  it('rejects shapes outside the map', () => {
    const solids = [{ x: 310, y: 0, width: 16, height: 16 }];
    expect(messages({ ...map, solids })).toContain('is outside the map');
  });

  it('rejects the same id used twice', () => {
    const npcs = [{ id: 'start', npcId: 'mira', x: 0, y: 0 }];
    expect(messages({ ...map, npcs })).toContain('duplicate id "start"');
  });

  it('needs at least one spawn point', () => {
    expect(messages({ ...map, spawnPoints: [] })).toHaveLength(1);
  });
});

it('skillDefinitionSchema rejects negative damage', () => {
  const skill = {
    id: 'cleave',
    name: 'Cleave',
    classId: 'warrior',
    unlockLevel: 1,
    mpCost: 10,
    cooldownMs: 3000,
    castTimeMs: 0,
    recoveryMs: 200,
    hitboxId: 'cleave',
    damageCoefficient: 1.8,
    followUps: [],
    protectsUser: false,
    maxTargets: 4,
    ultimate: false,
    lungeSpeed: 0,
    healShare: 0,
    statusEffectIds: [],
    animationId: 'warrior-cleave',
    vfxId: 'cleave',
    sfxId: 'cleave',
  };
  expect(skillDefinitionSchema.safeParse(skill).success).toBe(true);
  expect(skillDefinitionSchema.safeParse({ ...skill, damageCoefficient: -1 }).success).toBe(false);
});

it('spriteAssetSchema needs a frame rate for animations', () => {
  const sprite = {
    id: 'bird',
    width: 8,
    height: 8,
    frames: ['bird_0', 'bird_1'],
    frameRate: null,
    pivot: { x: 0.5, y: 1 },
    phases: null,
    hitboxes: {},
  };
  expect(spriteAssetSchema.safeParse(sprite).success).toBe(false);
  expect(spriteAssetSchema.safeParse({ ...sprite, frameRate: 6 }).success).toBe(true);
});
