import { describe, expect, it } from 'vitest';
import { DIRECTIONS, directionOf, GROUND_SQUASH, isInArc, limitToOne, vectorOf } from './geometry';

it.each(DIRECTIONS)('%s is the direction of its own arrow', (direction) =>
  expect(directionOf(vectorOf(direction))).toBe(direction),
);

it('limits only what is longer than one', () => {
  expect(limitToOne({ x: 0.2, y: 0.1 })).toEqual({ x: 0.2, y: 0.1 });
  const { x, y } = limitToOne({ x: 1, y: 1 });
  expect(Math.hypot(x, y)).toBeCloseTo(1);
});

describe('isInArc', () => {
  const here = { x: 100, y: 100 };
  const right = { x: 1, y: 0 };
  const hits = (x: number, y: number) => isInArc(here, right, 40, 120, { x, y }, 5);

  it('hits in front, up to the reach and the edge of the target', () => {
    expect(hits(130, 100)).toBe(true);
    expect(hits(144, 100)).toBe(true);
    expect(hits(146, 100)).toBe(false);
  });
  it('does not hit behind, but always what it stands in', () => {
    expect(hits(70, 100)).toBe(false);
    expect(hits(100, 100)).toBe(true);
  });
  it('reaches less far up and down, like it is drawn', () => {
    const down = { x: 0, y: 1 };
    const far = 45 * GROUND_SQUASH;
    expect(isInArc(here, down, 40, 120, { x: 100, y: 100 + far - 1 }, 5)).toBe(true);
    expect(isInArc(here, down, 40, 120, { x: 100, y: 100 + far + 1 }, 5)).toBe(false);
  });
});
