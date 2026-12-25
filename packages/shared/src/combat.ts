import { z } from 'zod';
import { appearanceSchema } from './character';
import { wornGearSchema } from './gear';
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
  /** How much faster attacks are. */
  tempo: z.number().min(1).max(2).optional(),
  /** How much faster they walk. */
  haste: z.number().min(1).max(2).optional(),
  /** So much more often a hit is critical. */
  critical: z.number().min(0).max(1).optional(),
  /** No monster sees them. It ends with their first blow. */
  hidden: z.literal(true).optional(),
  /** Friends this near get it too. */
  radius: z.number().positive().optional(),
});
export type BuffDefinition = z.infer<typeof buffDefinitionSchema>;

/** Something that flies. It goes over fences and water, and hits what it meets on its way. */
export const shotDefinitionSchema = z.strictObject({
  /** Logical pixels in a second. */
  speed: z.number().positive(),
  range: z.number().positive(),
  radius: z.number().positive(),
  /** Several at once open like a fan, this many degrees wide. */
  count: z.int().min(1).max(9),
  spread: z.number().min(0).max(180),
  /** It bursts at the first thing it meets, or at the end, and hits everything this near. */
  burst: z.number().positive().optional(),
});
export type ShotDefinition = z.infer<typeof shotDefinitionSchema>;

/** A place on the ground where something goes on. */
export const fieldDefinitionSchema = z.strictObject({
  /** How far away it can be put. 0 = around whoever makes it. */
  range: distance,
  radius: z.number().positive(),
  /** The first strike comes so long after the attack. */
  delayMs: ms,
  /** Then it strikes again and again. */
  strikes: z.int().min(1).max(20),
  everyMs: z.int().positive(),
  /** A trap: it waits this long for somebody to step on it, and strikes only then. */
  waitsMs: z.int().positive().optional(),
});
export type FieldDefinition = z.infer<typeof fieldDefinitionSchema>;

/** Blows that follow each other in one attack. The first comes at startupMs, and is one of them. */
export const comboDefinitionSchema = z.strictObject({
  strikes: z.int().min(2).max(16),
  everyMs: z.int().min(30),
  /** So far the attacker goes ahead from the first blow to the last. */
  way: distance,
  /** Everybody is hit only by one of the blows: for a cut in passing. */
  once: z.literal(true).optional(),
});
export type ComboDefinition = z.infer<typeof comboDefinitionSchema>;

/** The attacker goes to their target. Walls and fences stop them, as in a dash. */
export const leapDefinitionSchema = z.strictObject({
  range: z.number().positive(),
  /** So far behind the target they land, and turn round. Negative = before it. */
  beyond: z.number().min(-60).max(60),
  /** The way takes the last so many milliseconds before the blow. 0 = they are there at once. */
  takesMs: ms,
});
export type LeapDefinition = z.infer<typeof leapDefinitionSchema>;

/**
 * One attack. It hits everything inside an arc in front of the attacker, once, startupMs after it
 * began. Pictures and effects never decide who is hit.
 */
const attackDefinitionSchema = z.strictObject({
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
  /** How far targets are pushed away. Negative = pulled near, but never through the attacker. */
  knockback: z.number().min(-60),
  /** How long a hit stops its target, for a skill that stuns. */
  stunMs: z.int().positive().optional(),
  /** A hit does not stop what its target is doing. For quick attacks from far away. */
  light: z.literal(true).optional(),
  /** Targets walk with this share of their speed for a while. 0 = they cannot leave. */
  slow: z
    .strictObject({ share: z.number().min(0).max(1), durationMs: z.int().positive() })
    .optional(),
  /** Opens the guard of its targets: every hit of everybody is so much stronger for a while. */
  breaks: z
    .strictObject({ share: z.number().min(1).max(2), durationMs: z.int().positive() })
    .optional(),
  /** At most one of these three. Without them an attack hits its arc at once. */
  shot: shotDefinitionSchema.optional(),
  field: fieldDefinitionSchema.optional(),
  /** Lightning that jumps from one target to the next, up to maxTargets. */
  chain: z
    .strictObject({ jump: z.number().positive(), keeps: z.number().min(0).max(1) })
    .optional(),
  /** Gives HP to every player this near. 0 = only to its user. Its strength counts like a hit. */
  heal: z.strictObject({ coefficient: z.number().positive(), radius: distance }).optional(),
  /** How far the attacker steps forward. */
  lunge: distance,
  /** Only for attacks that hit an arc. */
  combo: comboDefinitionSchema.optional(),
  leap: leapDefinitionSchema.optional(),
  /** So much stronger is a blow from behind, or by somebody who was hidden. */
  ambush: z.number().min(1).max(3).optional(),
  /** What its user gets at the moment in which it would hit. */
  buff: buffDefinitionSchema.optional(),
  sfxId: contentIdSchema,
});

/**
 * Somebody who follows a player and fights for them. Nothing can hurt it, and what it does counts as
 * done by its player, with their strength.
 */
export const helperDefinitionSchema = z.strictObject({
  /** Also the name of its pictures. */
  id: contentIdSchema,
  name: z.string().min(1).max(40),
  /** Never wider than a player: wherever they stand, it can stand too. */
  radius: z.number().positive().max(8),
  moveSpeed: speed,
  /** It goes for monsters that are this near to its player. */
  sees: z.number().positive(),
  /** It also begins fights. The others only join in. */
  eager: z.literal(true).optional(),
  /** cooldownMs = its rest between two attacks. */
  attack: attackDefinitionSchema,
});
export type HelperDefinition = z.infer<typeof helperDefinitionSchema>;

export const skillDefinitionSchema = attackDefinitionSchema.extend({
  /** Helpers come. The same skill again sends the old ones away. */
  calls: z
    .strictObject({
      helper: helperDefinitionSchema,
      count: z.int().min(1).max(3),
      lastsMs: z.int().positive(),
      /** The companion makes room for them meanwhile. */
      instead: z.literal(true).optional(),
    })
    .optional(),
  /** What all helpers of the player do now. */
  orders: z
    .strictObject({
      /** How far away the player can point. 0 = each does it where it is. */
      range: distance,
      attack: attackDefinitionSchema.optional(),
      /** They walk and attack faster for a while. */
      hurry: z
        .strictObject({ share: z.number().min(1).max(2), durationMs: z.int().positive() })
        .optional(),
    })
    .optional(),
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
  /** What they are good at, in a few words. */
  role: z.string().min(1).max(40),
  /** How they look at first. */
  look: appearanceSchema,
  /** What they wear at first. */
  startGear: wornGearSchema,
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
  /** A helper that is always there. */
  companion: helperDefinitionSchema.optional(),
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
  /** Which gear it may leave. Its grade is rolled from the table of all monsters. */
  gear: z.array(
    z.strictObject({
      chance: z.number().min(0).max(1),
      /** One of these, all as likely. */
      pieces: z.array(contentIdSchema).min(1),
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
