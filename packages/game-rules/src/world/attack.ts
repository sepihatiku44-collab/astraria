import type { ComboHit, HitboxDefinition, SkillDefinition } from '@astraria/shared';

/** Combo hits and skills in one shape. */
export interface AttackSpec {
  id: string;
  startupMs: number;
  recoveryMs: number;
  cancelFromMs: number;
  damageCoefficient: number;
  maxTargets: number;
  lungeSpeed: number;
  animationId: string;
  vfxId: string;
  hitbox: HitboxDefinition;
}

export interface ActiveAttack {
  spec: AttackSpec;
  elapsedMs: number;
  /** Everyone already hit. One attack hits each target once. */
  hitIds: string[];
}

function findHitbox(hitboxes: readonly HitboxDefinition[], id: string): HitboxDefinition {
  const hitbox = hitboxes.find((item) => item.id === id);
  if (!hitbox) throw new Error(`Unknown hitbox "${id}"`);
  return hitbox;
}

export function specFromComboHit(hit: ComboHit, hitboxes: readonly HitboxDefinition[]): AttackSpec {
  const { hitboxId, ...rest } = hit;
  return { ...rest, hitbox: findHitbox(hitboxes, hitboxId) };
}

export function specFromSkill(
  skill: SkillDefinition,
  hitboxes: readonly HitboxDefinition[],
): AttackSpec {
  const hitbox = findHitbox(hitboxes, skill.hitboxId);
  return {
    id: skill.id,
    startupMs: skill.castTimeMs,
    recoveryMs: skill.recoveryMs,
    cancelFromMs: skill.castTimeMs + hitbox.activeMs + skill.recoveryMs, // skills cannot be cut short
    damageCoefficient: skill.damageCoefficient,
    maxTargets: skill.maxTargets,
    lungeSpeed: 0,
    animationId: skill.animationId,
    vfxId: skill.vfxId,
    hitbox,
  };
}

export const attackDurationMs = (spec: AttackSpec) =>
  spec.startupMs + spec.hitbox.activeMs + spec.recoveryMs;

/**
 * Moves the attack forward. Returns true if any part of this step was inside the active window, so
 * even a very long step cannot jump over a short hit.
 */
export function advanceAttack(attack: ActiveAttack, stepMs: number): boolean {
  const from = attack.elapsedMs;
  attack.elapsedMs += stepMs;
  const { startupMs, hitbox } = attack.spec;
  return attack.elapsedMs > startupMs && from < startupMs + hitbox.activeMs;
}
