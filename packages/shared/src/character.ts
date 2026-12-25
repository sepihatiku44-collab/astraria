import { z } from 'zod';
import { ownedGearSchema, wornGearSchema } from './gear';
import { contentIdSchema } from './ids';

/** What a player chooses for their hero. It never changes how strong they are. */
export const APPEARANCE_PARTS = ['face', 'eyes', 'skin', 'hair', 'hairColour'] as const;
export type AppearancePart = (typeof APPEARANCE_PARTS)[number];

/** face and hair are layers of the rig, the others are colours. See LOOKS in packages/content. */
export const appearanceSchema = z.strictObject({
  face: contentIdSchema,
  eyes: contentIdSchema,
  skin: contentIdSchema,
  hair: contentIdSchema,
  hairColour: contentIdSchema,
});
export type Appearance = z.infer<typeof appearanceSchema>;

export const characterNameSchema = z
  .string()
  .min(3, 'Use at least 3 letters')
  .max(16, 'Use at most 16 letters')
  .regex(/^[A-Za-z][A-Za-z0-9]*$/, 'Use only letters and numbers, and begin with a letter');

const count = z.int().min(0);

/** Everything that is kept about how far a hero has come. Only a server writes it to an account. */
export const characterStateSchema = z.strictObject({
  level: z.int().min(1),
  experience: count,
  coins: count,
  hp: z.number().min(0),
  mapId: contentIdSchema,
  x: z.number().min(0),
  y: z.number().min(0),
  /** What is seen. */
  worn: wornGearSchema,
  /** What makes them stronger. */
  armed: wornGearSchema,
  owned: ownedGearSchema,
  bag: z.array(z.strictObject({ itemId: contentIdSchema, count: z.int().min(1) })),
  quests: z.record(
    contentIdSchema,
    z.strictObject({ completed: z.boolean(), counts: z.array(count) }),
  ),
});
export type CharacterState = z.infer<typeof characterStateSchema>;

/** One line of the list of characters. */
export const characterSummarySchema = z.strictObject({
  id: z.uuid(),
  name: characterNameSchema,
  classId: contentIdSchema,
  look: appearanceSchema,
  level: z.int().min(1),
  mapId: contentIdSchema,
  worn: characterStateSchema.shape.worn,
});
export type CharacterSummary = z.infer<typeof characterSummarySchema>;

export const MAX_CHARACTERS = 3;
