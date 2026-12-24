import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

/** What each letter of the ground means. */
export const GROUND = {
  '~': { name: 'water', solid: true },
  '.': { name: 'grass', solid: false },
  ',': { name: 'meadow', solid: false },
  s: { name: 'sand', solid: false },
  '#': { name: 'cobble', solid: false },
  '=': { name: 'planks', solid: false },
} as const;
export type GroundCode = keyof typeof GROUND;

/** x, y = where something stands, in logical pixels. y goes DOWN, towards the camera. */
const place = z.strictObject({ x: z.number().min(0), y: z.number().min(0) });

/** A thing that can stand on a map. */
export const propDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  /** What nobody can walk through, measured from where the thing stands. */
  solids: z.array(
    z.strictObject({
      x: z.number(),
      y: z.number(),
      width: z.number().positive(),
      height: z.number().positive(),
    }),
  ),
});
export type PropDefinition = z.infer<typeof propDefinitionSchema>;

export const mapDefinitionSchema = z
  .strictObject({
    id: contentIdSchema,
    version: versionSchema,
    name: z.string().min(1).max(40),
    /** The sound of the surroundings. */
    ambienceId: contentIdSchema,
    tileSize: z.int().positive(),
    /** One text per row, one letter per tile. See GROUND. */
    ground: z.array(z.string().regex(/^[~.,s#=]+$/)).min(1),
    spawn: place,
    props: z.array(place.extend({ propId: contentIdSchema })),
    npcs: z.array(place.extend({ npcId: contentIdSchema })),
    /** Whoever steps into one is on another map. */
    portals: z.array(
      place.extend({
        id: contentIdSchema,
        radius: z.number().positive(),
        toMapId: contentIdSchema,
        /** Where they come out. */
        to: place,
        /** It stays closed until this quest is completed. */
        afterQuest: contentIdSchema.optional(),
      }),
    ),
    monsterGroups: z.array(
      place.extend({
        id: contentIdSchema,
        monsterId: contentIdSchema,
        count: z.int().min(1).max(20),
        /** They live inside this circle. */
        radius: z.number().positive(),
      }),
    ),
  })
  .refine(({ ground }) => ground.every((row) => row.length === ground[0]?.length), {
    message: 'all rows of the ground must be equally long',
    path: ['ground'],
  })
  .refine(
    ({ ground, tileSize, spawn, props, npcs, portals, monsterGroups }) => {
      const [width, height] = [(ground[0]?.length ?? 0) * tileSize, ground.length * tileSize];
      return [spawn, ...props, ...npcs, ...portals, ...monsterGroups].every(
        ({ x, y }) => x <= width && y <= height,
      );
    },
    { message: 'something stands outside of the map' },
  );
export type MapDefinition = z.infer<typeof mapDefinitionSchema>;
