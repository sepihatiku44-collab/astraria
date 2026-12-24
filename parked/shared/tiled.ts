import { z } from 'zod';
import { mapDefinitionSchema, type MapDefinition } from './map';

/**
 * Reads maps made with the Tiled editor (mapeditor.org), saved as JSON. Only the parts the game uses
 * are checked. Everything else that Tiled writes is ignored. docs/content-pipeline.md says how to
 * build a map.
 */
const propertiesSchema = z
  .array(z.object({ name: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }))
  .default([])
  .transform((list): Properties => new Map(list.map(({ name, value }) => [name, value])));
type Properties = ReadonlyMap<string, string | number | boolean>;

const objectSchema = z
  .object({
    id: z.int(),
    name: z.string().default(''),
    /** Shown as "Type" or "Class" in Tiled. Version 1.9 wrote it as "class". */
    type: z.string().default(''),
    class: z.string().default(''),
    x: z.number(),
    y: z.number(),
    width: z.number().default(0),
    height: z.number().default(0),
    gid: z.int().optional(),
    properties: propertiesSchema,
  })
  .transform(({ type, class: className, ...rest }) => ({ ...rest, kind: type || className }));

const layerBase = {
  name: z.string(),
  parallaxx: z.number().default(1),
  properties: propertiesSchema,
};
const layerSchema = z.discriminatedUnion('type', [
  z.object({
    ...layerBase,
    type: z.literal('tilelayer'),
    width: z.int().positive(),
    height: z.int().positive(),
    data: z.array(z.int(), 'set "Tile Layer Format" to CSV in the map properties'),
  }),
  z.object({ ...layerBase, type: z.literal('objectgroup'), objects: z.array(objectSchema) }),
]);

const tiledMapSchema = z.object({
  orientation: z.literal('orthogonal'),
  infinite: z.literal(false, 'turn off "Infinite" in the map properties'),
  width: z.int().positive(),
  height: z.int().positive(),
  tilewidth: z.int().positive(),
  tileheight: z.int().positive(),
  properties: propertiesSchema,
  layers: z.array(layerSchema),
  tilesets: z.array(z.object({ firstgid: z.int().positive() })).length(1, 'use one tileset'),
});

/** The part of a Tiled tileset that is needed: which picture each tile is. */
const tilesetSchema = z.object({
  tiles: z.array(z.object({ id: z.int(), type: z.string() })),
});

type Layer = z.infer<typeof layerSchema>;
type TileLayer = Extract<Layer, { type: 'tilelayer' }>;
type ObjectLayer = Extract<Layer, { type: 'objectgroup' }>;
type MapObject = z.infer<typeof objectSchema>;
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Tiled keeps "flipped" in the four highest bits of a tile number. */
const FLIP_BITS = 2 ** 28;

/** Turns painted tiles into as few boxes as possible: first rows, then equal rows on top of each other. */
export function mergeTiles({ width, data }: Pick<TileLayer, 'width' | 'data'>, tileSize: number) {
  const boxes: Rect[] = [];
  let above: Rect[] = [];
  for (let row = 0; row * width < data.length; row++) {
    const current: Rect[] = [];
    for (let column = 0; column < width; column++) {
      if (!data[row * width + column]) continue;
      const start = column;
      while (column + 1 < width && data[row * width + column + 1]) column++;
      const x = start * tileSize;
      const length = (column + 1 - start) * tileSize;
      const same = above.find((box) => box.x === x && box.width === length);
      if (same) same.height += tileSize;
      else boxes.push({ x, y: row * tileSize, width: length, height: tileSize });
      current.push(same ?? (boxes.at(-1) as Rect));
    }
    above = current;
  }
  return boxes;
}

const plainRect = ({ x, y, width, height }: Rect): Rect => ({
  x: Math.round(x),
  y: Math.round(y),
  width: Math.round(width),
  height: Math.round(height),
});

/** Throws an error that says what to fix in Tiled. */
export function importTiledMap(mapJson: unknown, tilesetJson: unknown): MapDefinition {
  const map = parse(tiledMapSchema, mapJson, 'Tiled map');
  const { tiles } = parse(tilesetSchema, tilesetJson, 'Tiled tileset');
  if (map.tilewidth !== map.tileheight) throw new Error('Tiled map: tiles must be square');
  const firstGid = map.tilesets[0]?.firstgid ?? 1;
  const pictures = new Map(tiles.map(({ id, type }) => [id + firstGid, type]));

  const roles = ['background', 'back', 'front', 'solid', 'one-way', 'places'];
  for (const { name, properties } of map.layers) {
    if (!roles.includes(String(properties.get('role')))) {
      throw new Error(`Tiled map: layer "${name}" needs a property "role": ${roles.join(', ')}`);
    }
  }
  const layersOf = (role: string) =>
    map.layers.filter((layer) => layer.properties.get('role') === role);
  const tileLayer = (role: string): TileLayer | undefined => {
    const [layer, more] = layersOf(role);
    if (more) throw new Error(`Tiled map: only one layer may have the role "${role}"`);
    if (layer && layer.type !== 'tilelayer') {
      throw new Error(`Tiled map: layer "${layer.name}" must be a tile layer`);
    }
    return layer;
  };
  const objectLayers = (role: string) =>
    layersOf(role).filter((layer): layer is ObjectLayer => layer.type === 'objectgroup');
  const pictureOf = (object: MapObject): string => {
    if (object.gid !== undefined && object.gid >= FLIP_BITS) {
      throw new Error(`Tiled map: object ${object.id} is flipped, which is not supported`);
    }
    const picture = object.gid === undefined ? undefined : pictures.get(object.gid);
    if (!picture) throw new Error(`Tiled map: object ${object.id} has no picture`);
    return picture;
  };

  const text = (key: string) => {
    const value = map.properties.get(key);
    return value === undefined || value === '' ? null : value;
  };
  const solid = tileLayer('solid');
  const oneWay = tileLayer('one-way');
  const boxes = (layer: TileLayer | undefined) => (layer ? mergeTiles(layer, map.tilewidth) : []);
  const decorations = (kind: 'back' | 'front') =>
    objectLayers(kind).flatMap((layer) =>
      layer.objects.map((object) => ({
        assetId: pictureOf(object),
        x: Math.round(object.x),
        y: Math.round(object.y),
        layer: kind,
        parallax: layer.parallaxx,
        motion: object.properties.get('motion') ?? 'none',
      })),
    );
  const places = objectLayers('places').flatMap(({ objects }) => objects);
  const known = ['spawn', 'safe-zone', 'enemies', 'portal', 'npc', 'interactable'];
  const odd = places.find(({ kind }) => !known.includes(kind));
  if (odd)
    throw new Error(`Tiled map: object ${odd.id} needs one of the types ${known.join(', ')}`);
  const all = (kind: string) => places.filter((place) => place.kind === kind);
  const point = ({ name, x, y }: MapObject) => ({ id: name, x: Math.round(x), y: Math.round(y) });
  const area = (object: MapObject) => ({ id: object.name, ...plainRect(object) });

  // The map schema has the last word, so a wrong or missing property is found there
  return parse(
    mapDefinitionSchema,
    {
      mapId: text('mapId'),
      version: text('version'),
      name: text('name'),
      tileSize: map.tilewidth,
      width: map.width * map.tilewidth,
      height: map.height * map.tileheight,
      maxPlayers: text('maxPlayers'),
      musicCue: text('musicCue'),
      ambienceCue: text('ambienceCue'),
      tilesets: {
        ground: solid?.properties.get('tileset'),
        platform: oneWay?.properties.get('tileset') ?? solid?.properties.get('tileset'),
      },
      backgroundLayers: objectLayers('background').flatMap(({ objects, parallaxx }) =>
        objects.map((object) => ({ assetId: pictureOf(object), parallax: parallaxx })),
      ),
      decorations: [...decorations('back'), ...decorations('front')],
      solids: boxes(solid),
      oneWayPlatforms: boxes(oneWay),
      spawnPoints: all('spawn').map(point),
      safeZones: all('safe-zone').map(plainRect),
      enemySpawnGroups: all('enemies').map((object) => ({
        ...area(object),
        enemyId: object.properties.get('enemyId'),
        level: object.properties.get('level') ?? 1,
        onDemand: object.properties.get('onDemand') ?? false,
        maxAlive: object.properties.get('maxAlive'),
        respawnMs: object.properties.get('respawnMs'),
      })),
      portals: all('portal').map((object) => ({
        ...area(object),
        targetMapId: object.properties.get('targetMapId'),
        targetSpawnId: object.properties.get('targetSpawnId'),
      })),
      npcs: all('npc').map((object) => ({
        ...point(object),
        npcId: object.properties.get('npcId'),
      })),
      interactables: all('interactable').map((object) => ({
        ...area(object),
        kind: object.properties.get('kind'),
        spawnId: object.properties.get('spawnId') ?? null,
      })),
    },
    'Tiled map',
  );
}

function parse<T extends z.ZodType>(schema: T, value: unknown, what: string): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new Error(`${what}: ${z.prettifyError(result.error)}`);
}
