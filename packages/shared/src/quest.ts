import { z } from 'zod';
import { contentIdSchema } from './ids';

const lines = z.array(z.string().min(1).max(240)).min(1);
const text = z.string().min(1).max(60);

export const questObjectiveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...{ type: z.literal('defeat'), text },
    ...{ monsterId: contentIdSchema, count: z.int().min(1) },
  }),
  /** The things are handed over at the end. */
  z.strictObject({
    ...{ type: z.literal('collect'), text },
    ...{ itemId: contentIdSchema, count: z.int().min(1) },
  }),
  z.strictObject({ type: z.literal('visit'), text, mapId: contentIdSchema }),
]);
export type QuestObjective = z.infer<typeof questObjectiveSchema>;

/** GAME_DESIGN.md section 11. */
export const questDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  /** The NPC who gives it and takes it back. */
  npcId: contentIdSchema,
  /** It can only begin after this one. */
  after: contentIdSchema.optional(),
  objectives: z.array(questObjectiveSchema).min(1),
  offer: lines,
  /** While it is not done yet. */
  reminder: lines,
  done: lines,
  rewards: z.strictObject({
    experience: z.int().min(0),
    coins: z.int().min(0),
    items: z.array(z.strictObject({ itemId: contentIdSchema, count: z.int().min(1) })),
    /** Gear that nobody can wear before. */
    gearIds: z.array(contentIdSchema),
  }),
});
export type QuestDefinition = z.infer<typeof questDefinitionSchema>;
