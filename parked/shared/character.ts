import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

/** What a player may colour. Never changes how strong a hero is. */
export const APPEARANCE_PARTS = ['hair', 'skin', 'eyes', 'outfit'] as const;
export type AppearancePart = (typeof APPEARANCE_PARTS)[number];

/** The ID of a colour for each part. "original" is the colour of the character sheet. */
export const appearanceSchema = z.strictObject({
  hair: contentIdSchema,
  skin: contentIdSchema,
  eyes: contentIdSchema,
  outfit: contentIdSchema,
});
export type Appearance = z.infer<typeof appearanceSchema>;

export const characterNameSchema = z
  .string()
  .min(3, 'Use at least 3 letters')
  .max(16, 'Use at most 16 letters')
  .regex(/^[A-Za-z][A-Za-z0-9]*$/, 'Use only letters and numbers, and begin with a letter');

const count = z.int().min(0);

export const itemStackSchema = z.strictObject({
  itemId: contentIdSchema,
  quantity: z.int().positive(),
  /** Place in the bag, from 0. */
  slot: count,
});
export type ItemStack = z.infer<typeof itemStackSchema>;

export const questProgressSchema = z.strictObject({
  questId: contentIdSchema,
  status: z.enum(['active', 'done']),
  /** The step that is open now, from 0. */
  step: count,
  /** What was already done for this step: how many, or which objects. */
  count,
  objects: z.array(contentIdSchema),
});
export type QuestProgress = z.infer<typeof questProgressSchema>;

/**
 * Everything that is kept about one character. Only a server (or the player's own device, for
 * characters without an account) writes it, always with applyActions from @aetheria/game-rules.
 */
export const characterSaveSchema = z.strictObject({
  id: z.uuid(),
  name: characterNameSchema,
  classId: contentIdSchema,
  appearance: appearanceSchema,
  level: z.int().min(1),
  /** Experience since the last level. */
  xp: count,
  mapId: contentIdSchema,
  spawnId: contentIdSchema,
  items: z.array(itemStackSchema),
  quests: z.array(questProgressSchema),
  /** Skills that the player has besides those that everyone has from the start. */
  unlockedSkillIds: z.array(contentIdSchema),
  /** How many defeats of each enemy group can still be believed, and when that was counted. */
  credit: z.strictObject({ atMs: count, groups: z.record(contentIdSchema, z.number().min(0)) }),
  /** Goes up with every change, so two devices cannot overwrite each other. */
  version: versionSchema,
});
export type CharacterSave = z.infer<typeof characterSaveSchema>;

/**
 * What a player says that happened. There is no experience, item or quest result in it: the rules
 * decide about those.
 */
export const progressActionSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('defeat'), groupId: contentIdSchema }),
  z.strictObject({ kind: z.literal('talk'), npcId: contentIdSchema }),
  z.strictObject({ kind: z.literal('interact'), objectId: contentIdSchema }),
  z.strictObject({ kind: z.literal('use-item'), itemId: contentIdSchema }),
  z.strictObject({ kind: z.literal('checkpoint'), spawnId: contentIdSchema }),
]);
export type ProgressAction = z.infer<typeof progressActionSchema>;

/** What came out of it, for messages and effects. */
export type ProgressEvent =
  | { type: 'xp'; amount: number }
  | { type: 'level-up'; level: number }
  | { type: 'item'; itemId: string; quantity: number }
  | { type: 'item-used'; itemId: string }
  | { type: 'quest-started'; questId: string }
  | { type: 'quest-step'; questId: string; step: number }
  | { type: 'quest-done'; questId: string }
  | { type: 'skill-unlocked'; skillId: string };

export const MAX_ACTIONS = 40;

/** Requests to the game service. See docs/accounts-and-saving.md. */
export const gameRequestSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('list') }),
  z.strictObject({
    op: z.literal('create'),
    name: characterNameSchema,
    classId: contentIdSchema,
    appearance: appearanceSchema,
  }),
  z.strictObject({ op: z.literal('delete'), characterId: z.uuid() }),
  z.strictObject({
    op: z.literal('act'),
    characterId: z.uuid(),
    /** The same batch sent twice counts once. */
    batchId: z.uuid(),
    actions: z.array(progressActionSchema).min(1).max(MAX_ACTIONS),
  }),
]);
export type GameRequest = z.infer<typeof gameRequestSchema>;

/** Why a request was refused. The page shows a sentence for each. */
export const GAME_ERRORS = [
  'signed-out',
  'invalid',
  'name-taken',
  'name-refused',
  'too-many',
  'not-found',
  'too-fast',
  'unavailable',
] as const;
export type GameError = (typeof GAME_ERRORS)[number];
