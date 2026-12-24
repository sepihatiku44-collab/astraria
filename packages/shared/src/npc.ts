import { z } from 'zod';
import { contentIdSchema } from './ids';

export const npcDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  role: z.string().min(1).max(40),
  /** Said one after the other. */
  greeting: z.array(z.string().min(1).max(240)).min(1),
});
export type NpcDefinition = z.infer<typeof npcDefinitionSchema>;
