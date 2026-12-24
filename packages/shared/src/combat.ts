import { z } from 'zod';
import { contentIdSchema } from './ids';

const ms = z.int().min(0);
const speed = z.number().min(0);

/**
 * Where an attack hits, for how long, and what the hit does to its target.
 * The box is measured from the feet of an attacker who faces right: x goes forward, y goes DOWN,
 * so a box in front of the chest has a negative y. Quality settings never change it.
 */
export const hitboxDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  x: z.int(),
  y: z.int(),
  width: z.int().positive(),
  height: z.int().positive(),
  activeMs: z.int().positive(),
  /** How long a target that loses its balance cannot act. */
  staggerMs: ms,
  /** Taken from the target's poise. See EnemyDefinition.poise. */
  poiseDamage: z.int().min(0),
  /** Logical pixels per second, away from the attacker and up. */
  knockback: z.strictObject({ x: speed, up: speed }),
  /** The box flies forward on its own, like an arrow. null = it stays with the attacker. */
  flight: z.strictObject({ speed: z.number().positive(), lifeMs: z.int().positive() }).nullable(),
});

/** One hit of a normal attack chain. */
export const comboHitSchema = z.strictObject({
  id: contentIdSchema,
  startupMs: ms,
  recoveryMs: ms,
  /** From this moment the next hit, a jump or a skill may replace the rest of the attack. */
  cancelFromMs: ms,
  hitboxId: contentIdSchema,
  damageCoefficient: z.number().min(0),
  maxTargets: z.int().min(1),
  /** Forward speed until the hit has ended. */
  lungeSpeed: speed,
  animationId: contentIdSchema,
  vfxId: contentIdSchema,
  sfxId: contentIdSchema,
});

const bodySchema = z.strictObject({ width: z.int().positive(), height: z.int().positive() });

export const movementDefinitionSchema = z.strictObject({
  runSpeed: speed,
  acceleration: speed,
  friction: speed,
  airAcceleration: speed,
  jumpSpeed: speed,
  /** How many more jumps are possible in the air. 1 = double jump. */
  airJumps: z.int().min(0).max(3),
  airJumpSpeed: speed,
});

/** A playable class. stats are those of level 1, and growth is added with every level. */
export const classDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1),
  /** One short sentence for the class selection. */
  summary: z.string().min(1).max(80),
  body: bodySchema,
  stats: z.strictObject({
    maxHp: z.int().positive(),
    maxMp: z.int().min(0),
    mpPerSecond: z.number().min(0),
    attack: z.int().min(0),
    defense: z.int().min(0),
    criticalChance: z.number().min(0).max(1),
  }),
  growth: z.strictObject({
    maxHp: z.number().min(0),
    maxMp: z.number().min(0),
    attack: z.number().min(0),
    defense: z.number().min(0),
  }),
  movement: movementDefinitionSchema,
  combo: z.array(comboHitSchema).min(1),
  skillIds: z.array(contentIdSchema).max(6),
});

export const enemyDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  name: z.string().min(1),
  body: bodySchema,
  /** At level 1. Groups of a map may have a higher level. */
  stats: z.strictObject({
    maxHp: z.int().positive(),
    attack: z.int().min(0),
    defense: z.int().min(0),
  }),
  /** Experience for a defeat, at level 1. */
  xp: z.int().min(0),
  /**
   * Hits stagger the enemy until its poise is used up. Then it cannot be staggered for
   * poiseRecoveryMs, so nobody can lock it in place for ever.
   */
  poise: z.int().positive(),
  poiseRecoveryMs: ms,
  patrolSpeed: speed,
  chaseSpeed: speed,
  detectRange: z.strictObject({ x: z.int().positive(), y: z.int().positive() }),
  /** How far it follows a player outside its own area. */
  leashRange: z.int().min(0),
  /** The short "I see you" pause before it chases. */
  detectMs: ms,
  attack: z.strictObject({
    id: contentIdSchema,
    range: z.int().positive(),
    windupMs: ms,
    recoverMs: ms,
    hitboxId: contentIdSchema,
    damageCoefficient: z.number().min(0),
    lungeSpeed: speed,
  }),
});

export type HitboxDefinition = z.infer<typeof hitboxDefinitionSchema>;
export type ComboHit = z.infer<typeof comboHitSchema>;
export type MovementDefinition = z.infer<typeof movementDefinitionSchema>;
export type ClassDefinition = z.infer<typeof classDefinitionSchema>;
export type EnemyDefinition = z.infer<typeof enemyDefinitionSchema>;
