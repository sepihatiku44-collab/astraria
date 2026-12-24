import { z } from 'zod';
import { contentIdSchema } from './ids';

/** GAME_DESIGN.md section 7. */
export const skillDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1),
  classId: contentIdSchema,
  /** The big one: its name fills the screen for a moment. */
  ultimate: z.boolean(),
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
  /** Forward speed from the first to the end of the last hit. */
  lungeSpeed: z.number().min(0),
  /** Part of the user's full HP that comes back with the last hit. 0.2 = one fifth. */
  healShare: z.number().min(0).max(1),
  statusEffectIds: z.array(contentIdSchema),
  animationId: contentIdSchema,
  vfxId: contentIdSchema,
  sfxId: contentIdSchema,
});

export type SkillDefinition = z.infer<typeof skillDefinitionSchema>;
