import { describe, expect, it } from 'vitest';
import { approach, clamp, createFixedStep } from './index';

describe('createFixedStep', () => {
  it.each([24, 30, 60, 90, 144])('runs 60 steps in one second at %i FPS', (fps) => {
    const clock = createFixedStep(60, 5);
    let steps = 0;
    for (let frame = 0; frame < fps; frame++) clock.advance(1000 / fps, () => steps++);
    expect(steps).toBe(60);
  });

  it('drops time after a long pause instead of freezing', () => {
    let steps = 0;
    createFixedStep(60, 5).advance(60_000, () => steps++);
    expect(steps).toBe(5);
  });

  it('returns the progress into the next step', () => {
    expect(createFixedStep(50, 5).advance(30, () => undefined)).toBeCloseTo(0.5);
  });

  it('ignores negative time', () => {
    expect(createFixedStep(60, 5).advance(-100, () => undefined)).toBe(0);
  });
});

it('approach never passes the target', () => {
  expect(approach(0, 10, 4)).toBe(4);
  expect(approach(8, 10, 4)).toBe(10);
  expect(approach(0, -10, 4)).toBe(-4);
});

it('clamp keeps a value inside the range', () => {
  expect([clamp(-5, 0, 10), clamp(5, 0, 10), clamp(50, 0, 10)]).toEqual([0, 5, 10]);
});
