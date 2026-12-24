import { describe, expect, it } from 'vitest';
import { readStick, STICK_RADIUS } from './stick';

describe('readStick', () => {
  it('ignores a finger that only rests', () =>
    expect(readStick(5, -5)).toMatchObject({ moveX: 0, moveY: 0 }));

  it('goes every way, with full speed before the edge', () => {
    expect(readStick(40, 0)).toMatchObject({ moveX: 1, moveY: 0 });
    const { moveX, moveY } = readStick(-30, 30);
    expect(Math.hypot(moveX, moveY)).toBeCloseTo(1);
    expect(moveX).toBeCloseTo(-moveY);
  });

  it('walks slowly when it is pushed a little', () => {
    const { moveY } = readStick(0, 15);
    expect(moveY).toBeGreaterThan(0.3);
    expect(moveY).toBeLessThan(0.6);
  });

  it('keeps the knob inside the ring', () => {
    const { x, y } = readStick(300, -400);
    expect(Math.hypot(x, y)).toBeCloseTo(STICK_RADIUS);
  });
});
