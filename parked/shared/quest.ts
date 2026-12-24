import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

const amount = z.int().positive();
export const itemGrantSchema = z.strictObject({ itemId: contentIdSchema, quantity: amount });

export const itemDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  version: versionSchema,
  name: z.string().min(1).max(40),
  description: z.string().min(1).max(160),
  category: z.enum(['consumable']),
  maxStack: z.int().min(1).max(999),
  /** Parts of the full HP and MP that it gives back. */
  restores: z.strictObject({ hp: z.number().min(0).max(1), mp: z.number().min(0).max(1) }),
});
export type ItemDefinition = z.infer<typeof itemDefinitionSchema>;

export const npcDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  /** What they say when there is nothing to do. */
  smallTalk: z.array(z.string().min(1).max(240)).min(1),
  /** They fill the bag up to these amounts at every visit, so nobody runs dry. */
  restock: z.array(itemGrantSchema),
});
export type NpcDefinition = z.infer<typeof npcDefinitionSchema>;

const objectiveSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('talk'), npcId: contentIdSchema }),
  z.strictObject({ kind: z.literal('defeat'), enemyId: contentIdSchema, count: amount }),
  /** Every one of these objects of the map, each once. */
  z.strictObject({ kind: z.literal('interact'), objectIds: z.array(contentIdSchema).min(1) }),
]);

export const questDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  version: versionSchema,
  name: z.string().min(1).max(40),
  steps: z
    .array(
      z.strictObject({
        /** What to do, for the tracker. */
        goal: z.string().min(1).max(60),
        objective: objectiveSchema,
        /** What the quest giver says while this step is open. A step to talk ends with it. */
        dialogue: z.array(z.string().min(1).max(240)).min(1),
      }),
    )
    .min(1),
  rewards: z.strictObject({
    xp: z.int().min(0),
    items: z.array(itemGrantSchema),
    /** Unlocks the ultimate of the hero's class. */
    unlocksUltimate: z.boolean(),
  }),
});
export type QuestDefinition = z.infer<typeof questDefinitionSchema>;
