import { nextRandom, type Random } from './random';

export const CRITICAL_MULTIPLIER = 1.5;
/** Damage varies by at most this much up or down. */
export const DAMAGE_VARIANCE = 0.08;

export interface DamageInput {
  attack: number;
  coefficient: number;
  defense: number;
  criticalChance: number;
}

/**
 * attack x coefficient, reduced by defense, then critical and a small variance.
 * 100 defense halves damage and more defense never reaches zero. Every hit does at least 1.
 * Elemental resistance joins this formula when elements exist.
 */
export function rollDamage(
  input: DamageInput,
  random: Random,
): { damage: number; critical: boolean } {
  const critical = nextRandom(random) < input.criticalChance;
  const variance = 1 + (nextRandom(random) * 2 - 1) * DAMAGE_VARIANCE;
  const base = input.attack * input.coefficient * (100 / (100 + input.defense));
  const damage = base * (critical ? CRITICAL_MULTIPLIER : 1) * variance;
  return { damage: Math.max(1, Math.round(damage)), critical };
}
