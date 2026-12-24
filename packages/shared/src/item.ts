import { z } from 'zod';
import { buffDefinitionSchema } from './combat';
import { contentIdSchema } from './ids';

/** Something for the bag. Its picture is "item-<id>". Gear is separate: see gear.ts. */
export const itemDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  description: z.string().min(1).max(160),
  kind: z.enum(['material', 'consumable']),
  /** So many lie in one place of the bag. */
  stack: z.int().min(1).max(999),
  /** What happens when it is used up. The buff has the ID of the item. */
  use: z
    .strictObject({
      heal: z.int().min(0),
      buff: buffDefinitionSchema.optional(),
      cooldownMs: z.int().min(0),
      sfxId: contentIdSchema,
    })
    .optional(),
});
export type ItemDefinition = z.infer<typeof itemDefinitionSchema>;
