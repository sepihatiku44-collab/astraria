import { describe, expect, it } from 'vitest';
import { readStick, STICK_RADIUS } from './stick';

describe('readStick', () => {
  it('ignores a finger that only rests', () => expect(readStick(6, -5).actions).toEqual([]));
  it('runs to both sides, also when the finger slides up or a little down', () => {
    expect(readStick(30, 0).actions).toEqual(['right']);
    expect(readStick(-30, -25).actions).toEqual(['left']);
    expect(readStick(40, 35).actions).toEqual(['right']);
  });
  it('points down only when it is clearly down', () => {
    expect(readStick(5, 40).actions).toEqual(['down']);
    expect(readStick(0, 14).actions).toEqual([]);
  });
  it('keeps the knob inside the ring', () => {
    const { x, y } = readStick(300, -400);
    expect(Math.hypot(x, y)).toBeCloseTo(STICK_RADIUS);
  });
});
