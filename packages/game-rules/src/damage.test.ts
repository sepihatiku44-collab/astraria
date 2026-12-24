import { describe, expect, it } from 'vitest';
import { CRITICAL_MULTIPLIER, DAMAGE_VARIANCE, rollDamage } from './damage';
import { createRandom, nextRandom } from './random';

const base = { attack: 100, coefficient: 1, defense: 0, criticalChance: 0 };
const roll = (input: Partial<typeof base>, times = 2000) => {
  const random = createRandom(7);
  return Array.from({ length: times }, () => rollDamage({ ...base, ...input }, random));
};

describe('rollDamage', () => {
  it('keeps the variance inside its limits and uses the whole range', () => {
    const values = roll({}).map(({ damage }) => damage);
    expect(Math.min(...values)).toBe(100 - DAMAGE_VARIANCE * 100);
    expect(Math.max(...values)).toBe(100 + DAMAGE_VARIANCE * 100);
  });

  it('halves damage at 100 defense', () => {
    for (const { damage } of roll({ defense: 100 })) expect(damage).toBeLessThanOrEqual(54);
  });

  it('always does at least 1', () => {
    expect(roll({ attack: 1, defense: 9999 }).every(({ damage }) => damage === 1)).toBe(true);
  });

  it('makes critical hits as often as asked, and stronger', () => {
    const results = roll({ criticalChance: 0.25 });
    const criticals = results.filter(({ critical }) => critical);
    expect(criticals.length / results.length).toBeCloseTo(0.25, 1);
    const weakest = 100 * CRITICAL_MULTIPLIER * (1 - DAMAGE_VARIANCE);
    for (const { damage } of criticals) expect(damage).toBeGreaterThanOrEqual(weakest);
  });
});

it('the same seed gives the same numbers', () => {
  const first = createRandom(42);
  const second = createRandom(42);
  const other = createRandom(43);
  const take = (random: typeof first) => Array.from({ length: 5 }, () => nextRandom(random));
  const numbers = take(first);
  expect(take(second)).toEqual(numbers);
  expect(take(other)).not.toEqual(numbers);
});
