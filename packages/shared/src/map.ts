import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

/** Map units are logical pixels. X goes right, Y goes DOWN, (0, 0) is the top left. */
const size = z.int().positive();
const pointSchema = z.strictObject({ x: z.int().min(0), y: z.int().min(0) });
const rectSchema = pointSchema.extend({ width: size, height: size });

export const mapDefinitionSchema = z
  .strictObject({
    mapId: contentIdSchema,
    version: versionSchema,
    name: z.string().min(1),
    tileSize: size,
    width: size,
    height: size,
    maxPlayers: z.int().min(1).max(40),
    /** Sound IDs. null = silent. */
    musicCue: contentIdSchema.nullable(),
    ambienceCue: contentIdSchema.nullable(),
    /** First part of the picture IDs: "ground" uses ground-top-0, ground-fill-0 and so on. */
    tilesets: z.strictObject({ ground: contentIdSchema, platform: contentIdSchema }),
    /** Drawn back to front. parallax 0 = never moves, 1 = moves with the world. */
    backgroundLayers: z.array(
      z.strictObject({ assetId: contentIdSchema, parallax: z.number().min(0).max(1) }),
    ),
    /** Pictures without collision. x and y are the picture's pivot, usually the middle of its foot. */
    decorations: z.array(
      pointSchema.extend({
        assetId: contentIdSchema,
        /** back = behind the terrain, front = in front of the characters. */
        layer: z.enum(['back', 'front']),
        parallax: z.number().min(0).max(1),
        /** flutter = flies around its place, for example a butterfly. */
        motion: z.enum(['none', 'flutter']),
      }),
    ),
    /** Blocks from every side. */
    solids: z.array(rectSchema).min(1),
    /** Can be jumped through from below. */
    oneWayPlatforms: z.array(rectSchema),
    spawnPoints: z.array(pointSchema.extend({ id: contentIdSchema })).min(1),
    portals: z.array(
      rectSchema.extend({
        id: contentIdSchema,
        targetMapId: contentIdSchema,
        targetSpawnId: contentIdSchema,
      }),
    ),
    safeZones: z.array(rectSchema),
    enemySpawnGroups: z.array(
      rectSchema.extend({
        id: contentIdSchema,
        enemyId: contentIdSchema,
        level: z.int().min(1).max(200),
        /** Comes only while a quest asks for this enemy. */
        onDemand: z.boolean(),
        maxAlive: z.int().min(1),
        respawnMs: z.int().min(0),
      }),
    ),
    npcs: z.array(pointSchema.extend({ id: contentIdSchema, npcId: contentIdSchema })),
    interactables: z.array(
      rectSchema.extend({
        id: contentIdSchema,
        kind: contentIdSchema,
        /** A waystone: whoever used it comes back at this spawn point. */
        spawnId: contentIdSchema.nullable(),
      }),
    ),
  })
  .superRefine((map, context) => {
    const fail = (path: (string | number)[], message: string) =>
      context.addIssue({ code: 'custom', path, message });

    const rectLists = {
      solids: map.solids,
      oneWayPlatforms: map.oneWayPlatforms,
      portals: map.portals,
      safeZones: map.safeZones,
      enemySpawnGroups: map.enemySpawnGroups,
      interactables: map.interactables,
    };
    for (const [key, rects] of Object.entries(rectLists)) {
      rects.forEach((rect, index) => {
        if (rect.x + rect.width > map.width || rect.y + rect.height > map.height) {
          fail([key, index], 'is outside the map');
        }
      });
    }
    for (const [key, points] of Object.entries({ spawnPoints: map.spawnPoints, npcs: map.npcs })) {
      points.forEach((point, index) => {
        if (point.x > map.width || point.y > map.height) fail([key, index], 'is outside the map');
      });
    }

    map.interactables.forEach(({ spawnId }, index) => {
      if (spawnId && !map.spawnPoints.some(({ id }) => id === spawnId)) {
        fail(['interactables', index], `unknown spawn point "${spawnId}"`);
      }
    });

    const seen = new Set<string>();
    for (const list of [
      map.spawnPoints,
      map.portals,
      map.enemySpawnGroups,
      map.npcs,
      map.interactables,
    ]) {
      for (const { id } of list) {
        if (seen.has(id)) fail([], `duplicate id "${id}"`);
        seen.add(id);
      }
    }
  });

export type MapDefinition = z.infer<typeof mapDefinitionSchema>;
