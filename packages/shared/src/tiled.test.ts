import { describe, expect, it } from 'vitest';
import { importTiledMap, mergeTiles } from './tiled';

const tileset = {
  tiles: [
    { id: 0, type: 'grass' },
    { id: 1, type: 'tree' },
    { id: 2, type: 'sky' },
  ],
};
const property = (name: string, value: string | number) => ({ name, type: 'x', value });
const role = (value: string, ...more: object[]) => ({
  name: value,
  properties: [property('role', value), ...more],
});
/** 6 × 4 tiles, the way Tiled 1.8 writes it, with some fields the game does not use. */
const tiled = () => ({
  type: 'map',
  version: '1.8',
  orientation: 'orthogonal',
  infinite: false,
  width: 6,
  height: 4,
  tilewidth: 16,
  tileheight: 16,
  properties: [
    property('mapId', 'tiny-hill'),
    property('version', 3),
    property('name', 'Tiny Hill'),
    property('maxPlayers', 10),
    property('musicCue', ''),
  ],
  tilesets: [{ firstgid: 1, source: 'tiny.tileset.json' }],
  layers: [
    {
      ...role('background'),
      type: 'objectgroup',
      parallaxx: 0.5,
      objects: [{ id: 1, gid: 3, x: 0, y: 64, width: 32, height: 64, type: '', name: '' }],
    },
    {
      ...role('back'),
      type: 'objectgroup',
      objects: [
        { id: 2, gid: 2, x: 40.4, y: 48, properties: [property('motion', 'flutter')] },
        { id: 3, gid: 2, x: 60, y: 48 },
      ],
    },
    {
      ...role('solid', property('tileset', 'ground')),
      type: 'tilelayer',
      width: 6,
      height: 4,
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    },
    {
      ...role('places'),
      type: 'objectgroup',
      objects: [
        { id: 4, name: 'start', type: 'spawn', x: 16, y: 48, point: true },
        {
          id: 5,
          name: 'field',
          type: 'enemies',
          ...{ x: 32, y: 16, width: 48, height: 32 },
          properties: [
            property('enemyId', 'mossling'),
            property('maxAlive', 2),
            property('respawnMs', 5000),
          ],
        },
      ],
    },
  ],
});

describe('importTiledMap', () => {
  it('turns layers and objects into a map for the game', () => {
    expect(importTiledMap(tiled(), tileset)).toEqual({
      mapId: 'tiny-hill',
      version: 3,
      name: 'Tiny Hill',
      tileSize: 16,
      width: 96,
      height: 64,
      maxPlayers: 10,
      musicCue: null,
      ambienceCue: null,
      tilesets: { ground: 'ground', platform: 'ground' },
      backgroundLayers: [{ assetId: 'sky', parallax: 0.5 }],
      decorations: [
        { assetId: 'tree', x: 40, y: 48, layer: 'back', parallax: 1, motion: 'flutter' },
        { assetId: 'tree', x: 60, y: 48, layer: 'back', parallax: 1, motion: 'none' },
      ],
      solids: [
        { x: 64, y: 16, width: 32, height: 32 },
        { x: 0, y: 48, width: 96, height: 16 },
      ],
      oneWayPlatforms: [],
      spawnPoints: [{ id: 'start', x: 16, y: 48 }],
      safeZones: [],
      enemySpawnGroups: [
        {
          ...{ id: 'field', level: 1, onDemand: false, x: 32, y: 16, width: 48, height: 32 },
          ...{ enemyId: 'mossling', maxAlive: 2, respawnMs: 5000 },
        },
      ],
      portals: [],
      npcs: [],
      interactables: [],
    });
  });

  const broken: [string, (map: ReturnType<typeof tiled>) => object, RegExp][] = [
    ['an endless map', (map) => ({ ...map, infinite: true }), /turn off "Infinite"/],
    ['a missing property', (map) => ({ ...map, properties: [] }), /mapId/],
    [
      'a layer without a role',
      (map) => ({ ...map, layers: [{ name: 'Layer 1', type: 'objectgroup', objects: [] }] }),
      /"Layer 1" needs a property "role"/,
    ],
    [
      'compressed tiles',
      (map) => ({
        ...map,
        layers: [{ ...role('solid'), type: 'tilelayer', width: 6, height: 4, data: 'eJw=' }],
      }),
      /CSV/,
    ],
    [
      'an unknown place',
      (map) => ({
        ...map,
        layers: [{ ...role('places'), type: 'objectgroup', objects: [{ id: 9, x: 0, y: 0 }] }],
      }),
      /object 9 needs one of the types/,
    ],
    [
      'a flipped picture',
      (map) => ({
        ...map,
        layers: [
          {
            ...role('front'),
            type: 'objectgroup',
            objects: [{ id: 9, gid: 2 ** 31 + 1, x: 0, y: 0 }],
          },
        ],
      }),
      /object 9 is flipped/,
    ],
  ];
  it.each(broken)('explains what is wrong with %s', (_name, change, message) => {
    expect(() => importTiledMap(change(tiled()), tileset)).toThrow(message);
  });
});

it('mergeTiles covers exactly the painted tiles without overlaps', () => {
  const width = 5;
  const data = [1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0];
  const covered = data.map(() => 0);
  for (const box of mergeTiles({ width, data }, 10)) {
    for (let y = box.y; y < box.y + box.height; y += 10) {
      for (let x = box.x; x < box.x + box.width; x += 10) {
        const index = (y / 10) * width + x / 10;
        covered[index] = (covered[index] ?? 0) + 1;
      }
    }
  }
  expect(covered).toEqual(data);
});
