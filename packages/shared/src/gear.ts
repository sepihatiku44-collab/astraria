import { z } from 'zod';
import { contentIdSchema } from './ids';

/** GAME_DESIGN.md section 10. */
export const GEAR_SLOTS = [
  'weapon',
  'offhand',
  'head',
  'body',
  'gloves',
  'boots',
  'accessory-1',
  'accessory-2',
  'costume',
] as const;
export const gearSlotSchema = z.enum(GEAR_SLOTS);
export type GearSlot = z.infer<typeof gearSlotSchema>;

/** Something to wear. How it looks is in the pictures "<id>-front" and "<id>-back". */
export const gearDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  slot: gearSlotSchema,
  description: z.string().min(1).max(160),
  /** What it covers completely: a costume hides the armour below it. */
  hides: z.array(gearSlotSchema).default([]),
  /** A hat presses the hair down, so its tips do not stick through. */
  pressesHair: z.boolean().default(false),
  /** It must be earned first. Everything else is free to try. */
  earned: z.boolean().default(false),
});
export type GearDefinition = z.infer<typeof gearDefinitionSchema>;

/** Gear that belongs together. All of it, worn and visible, shows the aura "aura-<id>". */
export const gearSetSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  pieces: z.array(contentIdSchema).min(2),
});
export type GearSet = z.infer<typeof gearSetSchema>;

/** What someone wears: an ID for each slot that is not empty. */
export const wornGearSchema = z.partialRecord(gearSlotSchema, contentIdSchema);
export type WornGear = Readonly<Partial<Record<GearSlot, string>>>;

const layerSchema = z.string().regex(/^[a-z]+(-[a-z0-9]+)*$/);

/**
 * How a figure is put together from separate pictures. Every layer has the same clips with the same
 * frames, and all of them follow one clock.
 */
export const rigDefinitionSchema = z
  .strictObject({
    id: contentIdSchema,
    /** Drawing order, from back to front. */
    layers: z.array(layerSchema).min(1),
    /** Where the pictures of a slot go: what is before the body, and what is behind it. */
    slots: z.record(gearSlotSchema, z.strictObject({ front: layerSchema, back: layerSchema })),
    clips: z.record(
      contentIdSchema,
      z.strictObject({
        frames: z.int().min(1),
        /** Frames per second. null = the rules say which frame it is. */
        frameRate: z.number().positive().nullable(),
      }),
    ),
    /** 0..1 inside every picture: where the feet are. */
    pivot: z.strictObject({ x: z.number(), y: z.number() }),
  })
  .refine(({ layers }) => new Set(layers).size === layers.length, 'a layer is there twice')
  .refine(
    ({ layers, slots }) =>
      Object.values(slots).every(
        ({ front, back }) =>
          layers.includes(back) &&
          layers.includes('body') &&
          layers.indexOf(back) < layers.indexOf('body') &&
          layers.indexOf('body') < layers.indexOf(front),
      ),
    'every slot needs a layer behind the body and one before it',
  );
export type RigDefinition = z.infer<typeof rigDefinitionSchema>;
