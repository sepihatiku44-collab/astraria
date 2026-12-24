import { describe, expect, it } from 'vitest';
import { createCameraPan, stepCameraPan, type CameraPan } from './camera-pan';

const run = (pan: CameraPan, direction: number, steps: number, maxX = 1000) => {
  for (let i = 0; i < steps; i++) pan = stepCameraPan(pan, direction, maxX, 1 / 60);
  return pan;
};

describe('stepCameraPan', () => {
  it('moves in the pressed direction and stops after release', () => {
    const moving = run(createCameraPan(100), 1, 60);
    expect(moving.x).toBeGreaterThan(200);
    const stopped = run(moving, 0, 60);
    expect(stopped.velocity).toBe(0);
    expect(run(stopped, 0, 60).x).toBe(stopped.x);
  });

  it('never leaves the map', () => {
    expect(run(createCameraPan(50), -1, 300).x).toBe(0);
    expect(run(createCameraPan(50), 1, 600).x).toBe(1000);
  });

  it('stays at the start when the screen is wider than the map', () => {
    expect(run(createCameraPan(), 1, 60, -200).x).toBe(0);
  });
});
