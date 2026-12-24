import { z } from 'zod';
import { contentIdSchema } from './ids';

const ms = z.int().min(0);
const color = z.int().min(0).max(0xffffff);
const point = z.strictObject({ x: z.number(), y: z.number() });

/**
 * When something is shown:
 * - start: the attack begins (casting)
 * - release: the startup is over and the first strike begins
 * - strike: every strike begins. strikes: only these, counted from 0
 * - last: the last strike begins
 * - end: the attack is over
 * - hit: a target is hit, at the place of the hit
 */
const moment = {
  on: z.enum(['start', 'release', 'strike', 'last', 'end', 'hit']),
  strikes: z.array(z.int().min(0)).min(1).nullable(),
  delayMs: ms,
  /** Decoration that is left out when the effects are set to low. */
  extra: z.boolean(),
};

const place = {
  /**
   * user: the feet of the attacker. area: somewhere in the area that the strike hits, on its
   * ground. hit: where a target was hit.
   */
  place: z.enum(['user', 'area', 'hit']),
  /** x goes forward, y goes DOWN. */
  offset: point,
  /** Up to this far to every side, by chance. */
  spread: point,
  /** Stands on the ground under this place. */
  onGround: z.boolean(),
  /** Moves with the attacker, and goes away when the attack is interrupted. */
  follow: z.boolean(),
};

const repeat = z.strictObject({ times: z.int().min(1).max(60), everyMs: ms });

/** An animated picture. */
const spriteCue = z.strictObject({
  kind: z.literal('sprite'),
  ...moment,
  ...place,
  repeat,
  /** One of them is taken by chance. */
  spriteIds: z.array(contentIdSchema).min(1),
  /** ground: light on the ground. back: behind the fighters. front: in front of them. */
  layer: z.enum(['ground', 'back', 'front']),
  /** add = light that shines on what is behind it. normal = a solid thing. */
  blend: z.enum(['add', 'normal']),
  scale: z.number().positive().max(4),
  alpha: z.number().min(0).max(1),
  /** Repeats its frames for this long. null = plays once. */
  holdMs: ms.nullable(),
  /** Appears and disappears softly. */
  fadeInMs: ms,
  fadeOutMs: ms,
  /** Pixels per second. */
  velocity: point,
});

/** Many small lights. */
const particlesCue = z.strictObject({
  kind: z.literal('particles'),
  ...moment,
  ...place,
  repeat,
  spriteIds: z.array(contentIdSchema).min(1),
  /**
   * burst: fly away to all sides. fountain: up and out. gather: from around to the middle.
   * rise: straight up. fall: down from above, slowly. ahead: the way the attacker looks.
   */
  pattern: z.enum(['burst', 'fountain', 'gather', 'rise', 'fall', 'ahead']),
  amount: z.int().min(1).max(60),
  /** Pixels per second, from the slowest to the fastest. */
  speed: z.tuple([z.number().min(0), z.number().min(0)]),
  lifeMs: z.tuple([z.int().min(50), z.int().min(50)]),
  gravity: z.number(),
});

const flashCue = z.strictObject({
  kind: z.literal('flash'),
  ...moment,
  color,
  alpha: z.number().min(0).max(1),
  forMs: ms,
});
/** The map gets dark, so the light of a skill shines. The fighters stay visible. */
const dimCue = z.strictObject({
  kind: z.literal('dim'),
  ...moment,
  color,
  alpha: z.number().min(0).max(1),
  forMs: ms,
});
const shakeCue = z.strictObject({
  kind: z.literal('shake'),
  ...moment,
  size: z.int().min(1).max(8),
  forMs: ms,
});
/** Coloured copies of the attacker stay behind for a moment. */
const ghostsCue = z.strictObject({
  kind: z.literal('ghosts'),
  ...moment,
  color,
  repeat,
});
/** The attacker cannot be seen. */
const vanishCue = z.strictObject({ kind: z.literal('vanish'), ...moment, forMs: ms });
const soundCue = z.strictObject({
  kind: z.literal('sound'),
  ...moment,
  sfxId: contentIdSchema,
  volume: z.number().min(0).max(1),
});

export const vfxCueSchema = z.discriminatedUnion('kind', [
  spriteCue,
  particlesCue,
  flashCue,
  dimCue,
  shakeCue,
  ghostsCue,
  vanishCue,
  soundCue,
]);

/** Everything that can be seen and heard of one attack. It never changes what the attack does. */
export const vfxDefinitionSchema = z.strictObject({
  id: contentIdSchema,
  /** The picture of what flies, for attacks with a flight. */
  projectile: z
    .strictObject({
      spriteId: contentIdSchema,
      /** Small lights that it loses on its way. */
      trailId: contentIdSchema.nullable(),
      /** Where it leaves the hand, in pixels above the middle of its hitbox. It sinks to it soon. */
      startsAbove: z.number().min(-60).max(60),
    })
    .nullable(),
  cues: z.array(vfxCueSchema).min(1),
});

export type VfxCue = z.infer<typeof vfxCueSchema>;
export type SpriteCue = z.infer<typeof spriteCue>;
export type ParticlesCue = z.infer<typeof particlesCue>;
export type VfxDefinition = z.infer<typeof vfxDefinitionSchema>;
