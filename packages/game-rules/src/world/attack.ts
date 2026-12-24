import type { ComboHit, HitboxDefinition, SkillDefinition } from '@astraria/shared';

/** One moment in an attack that can hit. */
export interface Strike {
  /** Position in the attack: 0 is the first strike. */
  index: number;
  /** Counts from the end of the startup. */
  atMs: number;
  hitbox: HitboxDefinition;
  damageCoefficient: number;
}

/** Combo hits and skills in one shape. */
export interface AttackSpec {
  id: string;
  startupMs: number;
  /** From the start of the first strike to the end of the last one. */
  activeMs: number;
  recoveryMs: number;
  cancelFromMs: number;
  maxTargets: number;
  /** Moves forward from lungeFromMs until the last strike has ended. */
  lungeSpeed: number;
  lungeFromMs: number;
  /** Part of the full HP that comes back when the last strike starts. */
  healShare: number;
  animationId: string;
  vfxId: string;
  protectsUser: boolean;
  strikes: readonly Strike[];
}

export interface ActiveAttack {
  spec: AttackSpec;
  elapsedMs: number;
  /** The strike that hitIds belongs to. */
  strikeIndex: number;
  /** Everyone already hit by this strike. One strike hits each target once. */
  hitIds: string[];
  /** How many strikes have begun. */
  startedStrikes: number;
}

function findHitbox(hitboxes: readonly HitboxDefinition[], id: string): HitboxDefinition {
  const hitbox = hitboxes.find((item) => item.id === id);
  if (!hitbox) throw new Error(`Unknown hitbox "${id}"`);
  return hitbox;
}

export function specFromComboHit(hit: ComboHit, hitboxes: readonly HitboxDefinition[]): AttackSpec {
  const { hitboxId, damageCoefficient, ...rest } = hit;
  const hitbox = findHitbox(hitboxes, hitboxId);
  return {
    ...rest,
    activeMs: hitbox.activeMs,
    lungeFromMs: 0,
    healShare: 0,
    protectsUser: false,
    strikes: [{ index: 0, atMs: 0, hitbox, damageCoefficient }],
  };
}

export function specFromSkill(
  skill: SkillDefinition,
  hitboxes: readonly HitboxDefinition[],
): AttackSpec {
  const { hitboxId, damageCoefficient } = skill;
  const strikes = [{ atMs: 0, hitboxId, damageCoefficient }, ...skill.followUps].map(
    ({ hitboxId: id, ...strike }, index) => ({
      ...strike,
      index,
      hitbox: findHitbox(hitboxes, id),
    }),
  );
  const activeMs = Math.max(...strikes.map(({ atMs, hitbox }) => atMs + hitbox.activeMs));
  return {
    id: skill.id,
    startupMs: skill.castTimeMs,
    activeMs,
    recoveryMs: skill.recoveryMs,
    cancelFromMs: skill.castTimeMs + activeMs + skill.recoveryMs, // skills cannot be cut short
    maxTargets: skill.maxTargets,
    lungeSpeed: skill.lungeSpeed,
    lungeFromMs: skill.castTimeMs,
    healShare: skill.healShare,
    animationId: skill.animationId,
    vfxId: skill.vfxId,
    protectsUser: skill.protectsUser,
    strikes,
  };
}

export const attackDurationMs = (spec: AttackSpec) =>
  spec.startupMs + spec.activeMs + spec.recoveryMs;

/** The strikes that were active at any time between two moments of an attack. */
export function strikesBetween(spec: AttackSpec, fromMs: number, toMs: number): Strike[] {
  return spec.strikes.filter(({ atMs, hitbox }) => {
    const start = spec.startupMs + atMs;
    return toMs > start && fromMs < start + hitbox.activeMs;
  });
}

/**
 * Moves the attack forward and returns the strikes that can hit now. Looks at the whole step, so even
 * a very long step cannot jump over a short strike.
 */
export function advanceAttack(attack: ActiveAttack, stepMs: number): Strike[] {
  const from = attack.elapsedMs;
  attack.elapsedMs += stepMs;
  return strikesBetween(attack.spec, from, attack.elapsedMs);
}
