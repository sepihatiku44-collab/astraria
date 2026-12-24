import { z } from 'zod';
import { contentIdSchema } from './ids';

/** GAME_DESIGN.md section 7. */
export const skillDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1),
  classId: contentIdSchema,
  unlockLevel: z.int().min(1).max(200),
  mpCost: z.int().min(0),
  cooldownMs: z.int().min(0),
  castTimeMs: z.int().min(0),
  recoveryMs: z.int().min(0),
  hitboxId: contentIdSchema,
  damageCoefficient: z.number().min(0),
  /** More hits after the first one, each with its own area. atMs counts from the first hit. */
  followUps: z.array(
    z.strictObject({
      atMs: z.int().min(1),
      hitboxId: contentIdSchema,
      damageCoefficient: z.number().min(0),
    }),
  ),
  /** True = nothing can hit the user while the skill runs. */
  protectsUser: z.boolean(),
  maxTargets: z.int().min(1),
  statusEffectIds: z.array(contentIdSchema),
  animationId: contentIdSchema,
  vfxId: contentIdSchema,
  sfxId: contentIdSchema,
});

export type SkillDefinition = z.infer<typeof skillDefinitionSchema>;
