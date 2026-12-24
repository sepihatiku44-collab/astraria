import type { MapDefinition } from '@astraria/shared';

export interface TerrainTile {
  x: number;
  y: number;
  assetId: string;
}

/** Chooses a picture for every terrain tile. Collision shapes stay the only source of truth. */
export function buildTerrain(map: MapDefinition): TerrainTile[] {
  const size = map.tileSize;
  const { ground, platform: plank } = map.tilesets;
  const tiles: TerrainTile[] = [];
  const solidAt = (x: number, y: number) =>
    map.solids.some((s) => x >= s.x && x < s.x + s.width && y >= s.y && y < s.y + s.height);

  for (const solid of map.solids) {
    for (let y = solid.y; y < solid.y + solid.height; y += size) {
      for (let x = solid.x; x < solid.x + solid.width; x += size) {
        const column = x / size;
        const row = y / size;
        let assetId: string;
        if (!solidAt(x, y - size)) assetId = `${ground}-top-${column % 3}`;
        else if (y + size >= map.height) assetId = `${ground}-deep`;
        else {
          // A fixed pattern that looks random, with a stone in about 1 of 9 tiles
          const mix = (column * 7 + row * 13 + column * row) % 9;
          assetId = `${ground}-fill-${mix === 4 ? 2 : mix % 2}`;
        }
        tiles.push({ x, y, assetId });
        // The open sides of steps
        const part = solidAt(x, y - size) ? 'edge' : 'corner';
        if (x > 0 && !solidAt(x - size, y)) tiles.push({ x, y, assetId: `${ground}-${part}-left` });
        if (x + size < map.width && !solidAt(x + size, y)) {
          tiles.push({ x, y, assetId: `${ground}-${part}-right` });
        }
      }
    }
  }
  for (const platform of map.oneWayPlatforms) {
    const right = platform.x + platform.width - size;
    for (let x = platform.x; x <= right; x += size) {
      const part = x === platform.x ? 'left' : x === right ? 'right' : 'mid';
      tiles.push({ x, y: platform.y, assetId: `${plank}-${part}` });
    }
  }
  return tiles;
}
