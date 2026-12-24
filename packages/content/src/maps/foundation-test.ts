import type { MapDefinition } from '@astraria/shared';

const GROUND_Y = 448;

/**
 * Phase 0 test map: proves that map data, art, camera and scaling work together.
 * It is not a playable level. Phase 1 adds the first real map.
 */
export const foundationTestMap: MapDefinition = {
  mapId: 'foundation-test',
  version: 1,
  name: 'Foundation Test',
  tileSize: 16,
  width: 1920,
  height: 512,
  maxPlayers: 1,
  musicCue: null,
  tilesets: ['ground', 'platform'],
  backgroundLayers: [
    { assetId: 'sky', parallax: 0 },
    { assetId: 'hills-far', parallax: 0.2 },
    { assetId: 'hills-near', parallax: 0.45 },
  ],
  solids: [
    { x: 0, y: GROUND_Y, width: 1920, height: 64 },
    { x: 1200, y: GROUND_Y - 32, width: 224, height: 32 },
    { x: 1296, y: GROUND_Y - 64, width: 128, height: 32 },
  ],
  oneWayPlatforms: [
    { x: 304, y: 384, width: 80, height: 16 },
    { x: 416, y: 336, width: 96, height: 16 },
    { x: 832, y: 384, width: 112, height: 16 },
    { x: 1520, y: 352, width: 96, height: 16 },
  ],
  spawnPoints: [{ id: 'start', x: 96, y: GROUND_Y }],
  portals: [],
  safeZones: [],
  enemySpawnGroups: [],
  npcs: [],
  interactables: [],
};
