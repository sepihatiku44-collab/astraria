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

/** From plain to the best. GAME_DESIGN.md section 10. */
export const GRADES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export const gradeSchema = z.enum(GRADES);
export type Grade = z.infer<typeof gradeSchema>;

/** What a piece of gear adds to a hero. */
export const strengthSchema = z.strictObject({
  maxHp: z.int().min(0),
  power: z.int().min(0),
  defense: z.int().min(0),
  /** A part of 1: 0.02 = two more critical hits in a hundred. */
  criticalChance: z.number().min(0).max(0.5),
});
export type Strength = z.infer<typeof strengthSchema>;

/** What a found piece can be, for all monsters. The chances of the grades are shown to players. */
export const gradeTableSchema = z.record(
  gradeSchema,
  z.strictObject({
    /** How likely it is among found pieces. All together are 1. */
    chance: z.number().min(0).max(1),
    /** How much stronger than common it is. */
    share: z.number().min(1),
    /** Coins for a piece that one has already, for each level of the piece. */
    coins: z.int().min(1),
  }),
);
export type GradeTable = z.infer<typeof gradeTableSchema>;

/** What somebody has found, and the best grade of it. */
export const ownedGearSchema = z.record(contentIdSchema, gradeSchema);
export type OwnedGear = Readonly<Record<string, Grade>>;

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
  /** Its look must be earned first. All other looks are free to try. */
  earned: z.boolean().default(false),
  /** Its strength counts only from this level of the hero. */
  level: z.int().min(1).default(1),
  /**
   * When it is common. Nobody has this for free, not even of the first clothes: the piece must be
   * found. null = only a look.
   */
  strength: strengthSchema.nullable().default(null),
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
