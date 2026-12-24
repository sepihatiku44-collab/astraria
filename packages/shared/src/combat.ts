import { z } from 'zod';
import { contentIdSchema } from './ids';

const ms = z.int().min(0);
const speed = z.number().min(0);
/** Logical pixels on the ground. */
const distance = z.number().min(0);

/** Something good that stays on someone for a while. */
export const buffDefinitionSchema = z.strictObject({
  durationMs: z.int().positive(),
  /** Share of every damage that still gets through. */
  damageTaken: z.number().min(0).max(1),
  /** How much stronger every hit is. 1 = the same. */
  damageDealt: z.number().min(1).max(3),
  /** HP that come back every second. */
  healing: z.number().min(0),
});
export type BuffDefinition = z.infer<typeof buffDefinitionSchema>;

/**
 * One attack. It hits everything inside an arc in front of the attacker, once, startupMs after it
 * began. Pictures and effects never decide who is hit.
 */
export const skillDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  description: z.string().min(1).max(160),
  startupMs: ms,
  recoveryMs: ms,
  cooldownMs: ms,
  reach: distance,
  /** How wide the arc is, in degrees. 360 = all around. */
  arc: z.number().min(1).max(360),
  coefficient: z.number().min(0),
  /** 0 = it hits nobody, for a skill that only helps. */
  maxTargets: z.int().min(0),
  /** How far targets are pushed away. */
  knockback: distance,
  /** How long a hit stops its target, for a skill that stuns. */
  stunMs: z.int().positive().optional(),
  /** How far the attacker steps forward. */
  lunge: distance,
  /** What its user gets at the moment in which it would hit. */
  buff: buffDefinitionSchema.optional(),
  sfxId: contentIdSchema,
});
export type SkillDefinition = z.infer<typeof skillDefinitionSchema>;

/** A quick way out of danger. It also breaks off an attack, and nothing can hit during it. */
export const dashDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  description: z.string().min(1).max(160),
  distance: z.number().positive(),
  durationMs: z.int().positive(),
  cooldownMs: ms,
  sfxId: contentIdSchema,
});
export type DashDefinition = z.infer<typeof dashDefinitionSchema>;

/** Every class has a basic attack, a dash and this many skills. */
export const SKILLS_PER_CLASS = 5;

export const classDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  summary: z.string().min(1).max(120),
  /** The head and the hair of the figure. */
  look: z.strictObject({ face: contentIdSchema, hair: contentIdSchema }),
  /** Half the width of the feet, for collisions. */
  radius: z.number().positive(),
  moveSpeed: speed,
  stats: z.strictObject({
    maxHp: z.int().positive(),
    power: z.int().min(0),
    defense: z.int().min(0),
    criticalChance: z.number().min(0).max(1),
  }),
  basicAttack: skillDefinitionSchema,
  dash: dashDefinitionSchema,
  /** In the order of the hotbar. */
  skills: z.array(skillDefinitionSchema).length(SKILLS_PER_CLASS),
});
export type ClassDefinition = z.infer<typeof classDefinitionSchema>;

/** A species. Where it lives is in the map. */
export const monsterDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  radius: z.number().positive(),
  stats: z.strictObject({
    maxHp: z.int().positive(),
    power: z.int().min(0),
    defense: z.int().min(0),
  }),
  patrolSpeed: speed,
  chaseSpeed: speed,
  patrolRadius: distance,
  aggroRange: distance,
  /** How far from its home it follows someone. */
  leashRange: distance,
  /** "I see you": the pause before it chases. */
  alertMs: ms,
  /** How long a hit stops it. */
  hitStunMs: ms,
  respawnMs: ms,
  /** Base EXP for whoever defeats it. */
  experience: z.int().min(0),
  coins: z.strictObject({ min: z.int().min(0), max: z.int().min(0) }),
  loot: z.array(
    z.strictObject({
      itemId: contentIdSchema,
      chance: z.number().min(0).max(1),
      min: z.int().min(1),
      max: z.int().min(1),
    }),
  ),
  attack: z.strictObject({
    /** A leap hits where it lands. A charge hits everything on a straight way. */
    kind: z.enum(['leap', 'charge']),
    /** It begins the attack when the player is this near. */
    range: distance,
    /** The warning on the ground shows this long. */
    windupMs: z.int().min(200),
    strikeMs: z.int().positive(),
    recoverMs: ms,
    /** So much farther than the place of the player it goes. */
    overrun: z.number().min(0),
    /** The circle on the ground that is hit, or half the width of the way. */
    impactRadius: z.number().positive(),
    coefficient: z.number().min(0),
  }),
});
export type MonsterDefinition = z.infer<typeof monsterDefinitionSchema>;
