import { describe, expect, it } from 'vitest';
import { DAMAGE_VARIANCE, MITIGATION_FACTOR, rollDamage } from './damage';
import { createRandom, nextRandom } from './random';

const base = { power: 100, coefficient: 1, defense: 0, criticalChance: 0 };
const roll = (input: Partial<typeof base> & { elementalModifier?: number }, times = 2000) => {
  const random = createRandom(7);
  return Array.from({ length: times }, () => rollDamage({ ...base, ...input }, random));
};
const average = (list: { damage: number }[]) =>
  list.reduce((sum, { damage }) => sum + damage, 0) / list.length;

describe('rollDamage', () => {
  it('keeps the variance inside its limits', () => {
    const values = roll({}).map(({ damage }) => damage);
    expect(Math.min(...values)).toBe(100 - DAMAGE_VARIANCE * 100);
    expect(Math.max(...values)).toBe(100 + DAMAGE_VARIANCE * 100 - 1); // rounded down
  });

  it('takes a part of the defense off', () =>
    expect(average(roll({ defense: 50 }))).toBeCloseTo(100 - 50 * MITIGATION_FACTOR, -0.5));

  it('always does at least 1', () =>
    expect(roll({ power: 1, defense: 9999 }).every(({ damage }) => damage === 1)).toBe(true));

  it('grows with the coefficient and the element', () => {
    expect(average(roll({ coefficient: 2 }))).toBeGreaterThan(195);
    expect(average(roll({ elementalModifier: 0.5 }))).toBeLessThan(51);
  });

  it('makes critical hits as often as asked, and stronger', () => {
    const results = roll({ criticalChance: 0.25 });
    const criticals = results.filter(({ critical }) => critical);
    expect(criticals.length / results.length).toBeCloseTo(0.25, 1);
    for (const { damage } of criticals) expect(damage).toBeGreaterThanOrEqual(138);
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
