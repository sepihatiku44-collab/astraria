import { describe, expect, it } from 'vitest';
import { createFollowCamera, stepFollowCamera } from './follow-camera';

const map = { width: 3200, height: 512 };
const view = { width: 480, height: 270 };
const target = (x: number, y = 448, facing: -1 | 1 = 1) => ({ x, y, facing });

describe('follow camera', () => {
  it('never shows anything outside the map', () => {
    const camera = createFollowCamera(target(10), view, map);
    expect(camera).toMatchObject({ x: 0, y: 512 - 270 });
    for (let i = 0; i < 300; i++) {
      stepFollowCamera(camera, target(3190, 20), view, map, 1 / 60, true);
      expect(camera.x).toBeGreaterThanOrEqual(0);
      expect(camera.x).toBeLessThanOrEqual(3200 - 480);
      expect(camera.y).toBeGreaterThanOrEqual(0);
    }
    expect(camera.x).toBeCloseTo(3200 - 480, 0);
  });

  it('stays still for small moves', () => {
    const camera = createFollowCamera(target(1000), view, map);
    const { x } = camera;
    for (let i = 0; i < 60; i++) {
      stepFollowCamera(camera, target(1010), view, map, 1 / 60, false);
    }
    expect(camera.x).toBe(x);
  });

  it('shows more in front of the player, unless motion is reduced', () => {
    const settle = (facing: -1 | 1, lookAhead: boolean) => {
      const camera = createFollowCamera(target(1000), view, map);
      for (let i = 0; i < 300; i++) {
        stepFollowCamera(camera, target(1000, 448, facing), view, map, 1 / 60, lookAhead);
      }
      return camera.x + view.width / 2;
    };
    expect(settle(1, true)).toBeGreaterThan(1020);
    expect(settle(-1, true)).toBeLessThan(980);
    expect(settle(1, false)).toBe(1000);
  });

  it('moves the same way at every frame rate', () => {
    const follow = (rate: number) => {
      const camera = createFollowCamera(target(1000), view, map);
      for (let i = 0; i < rate / 2; i++) {
        stepFollowCamera(camera, target(1300), view, map, 1 / rate, false);
      }
      return camera.x;
    };
    expect(follow(30)).toBeCloseTo(follow(120), 0);
  });

  it('keeps the ground at the bottom of a screen taller than the map', () => {
    const tall = { width: 480, height: 600 };
    expect(createFollowCamera(target(100), tall, map).y).toBe(512 - 600);
  });
});
