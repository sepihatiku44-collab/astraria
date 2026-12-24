import { nextRandom, type Random } from './random';

export const CRITICAL_MULTIPLIER = 1.5;
/** Damage varies by at most this much up or down. */
export const DAMAGE_VARIANCE = 0.08;
/** How much of the defense is taken off the damage. */
export const MITIGATION_FACTOR = 0.6;

export interface DamageInput {
  power: number;
  coefficient: number;
  defense: number;
  criticalChance: number;
  /** 1 = neutral. Elements do not exist yet, so everything is neutral. */
  elementalModifier?: number;
}

/** The prototype formula of GAME_DESIGN.md section 5, and critical hits. */
export function rollDamage(
  { power, coefficient, defense, criticalChance, elementalModifier = 1 }: DamageInput,
  random: Random,
): { damage: number; critical: boolean } {
  const critical = nextRandom(random) < criticalChance;
  const variance = 1 + (nextRandom(random) * 2 - 1) * DAMAGE_VARIANCE;
  const base = (power * coefficient - defense * MITIGATION_FACTOR) * elementalModifier * variance;
  return { damage: Math.max(1, Math.floor(base * (critical ? CRITICAL_MULTIPLIER : 1))), critical };
}
