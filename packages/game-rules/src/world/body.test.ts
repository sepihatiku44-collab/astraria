import { describe, expect, it } from 'vitest';
import {
  bodyBox,
  createBody,
  dropThrough,
  floorAt,
  hasFloorAhead,
  moveBody,
  type Terrain,
} from './body';
import { overlaps } from './geometry';

const terrain: Terrain = {
  width: 400,
  height: 400,
  solids: [
    { x: 0, y: 300, width: 400, height: 100 },
    { x: 200, y: 200, width: 20, height: 100 }, // wall
    { x: 60, y: 120, width: 40, height: 10 }, // ceiling
  ],
  oneWayPlatforms: [{ x: 100, y: 240, width: 60, height: 16 }],
};
const size = { width: 18, height: 38 };
const RATES = [10, 20, 30, 60, 144, 1000];

function run(body: ReturnType<typeof createBody>, rate: number, seconds: number) {
  for (let i = 0; i < rate * seconds; i++) moveBody(body, terrain, 1 / rate);
  return body;
}

describe.each(RATES)('at %i steps per second', (rate) => {
  it('lands exactly on the ground, however fast it falls', () => {
    const body = createBody(20, 40, size);
    body.vy = 5000;
    run(body, rate, 1);
    expect(body).toMatchObject({ y: 300, vy: 0, grounded: true });
  });

  it('lands on a one-way platform from above and passes it from below', () => {
    const falling = run(createBody(130, 100, size), rate, 1);
    expect(falling.y).toBe(240);

    const jumping = createBody(130, 300, size);
    jumping.vy = -375;
    let highest = jumping.y;
    for (let i = 0; i < rate * 2; i++) {
      moveBody(jumping, terrain, 1 / rate);
      highest = Math.min(highest, jumping.y);
    }
    expect(highest).toBeLessThan(240);
    expect(jumping.y).toBe(240);
  });

  it('stops at walls from both sides, even at a very high speed', () => {
    const right = createBody(150, 300, size);
    right.vx = 9000;
    expect(moveBody(right, terrain, 1 / rate)).toBe(9000 / rate > 41);
    for (let i = 0; i < rate; i++) {
      right.vx = 9000;
      moveBody(right, terrain, 1 / rate);
    }
    expect(right.x).toBe(200 - 9);

    const left = createBody(300, 300, size);
    for (let i = 0; i < rate; i++) {
      left.vx = -9000;
      moveBody(left, terrain, 1 / rate);
    }
    expect(left.x).toBe(220 + 9);
  });

  it('hits its head on a ceiling', () => {
    const body = createBody(80, 200, size);
    body.vy = -2000;
    moveBody(body, terrain, 1 / rate);
    for (let i = 0; i < rate / 2; i++) {
      moveBody(body, terrain, 1 / rate);
      expect(overlaps(bodyBox(body), terrain.solids[2] as never)).toBe(false);
    }
    expect(body.y).toBeGreaterThan(130);
  });

  it('jumps equally high', () => {
    const body = createBody(30, 300, size);
    body.vy = -375;
    let highest = 300;
    for (let i = 0; i < rate; i++) {
      moveBody(body, terrain, 1 / rate);
      highest = Math.min(highest, body.y);
    }
    // 375 squared / (2 x gravity) = 71.7. Long steps may only miss the very top.
    expect(300 - highest).toBeGreaterThan(rate < 20 ? 68 : 71);
    expect(300 - highest).toBeLessThan(71.8);
  });
});

it('drops through one-way platforms but never through solid ground', () => {
  const body = run(createBody(130, 200, size), 60, 1);
  expect(body.y).toBe(240);
  expect(dropThrough(body, terrain)).toBe(true);
  run(body, 60, 1);
  expect(body.y).toBe(300);
  expect(dropThrough(body, terrain)).toBe(false);
});

it('stays inside the map', () => {
  const body = createBody(20, 300, size);
  body.vx = -9000;
  moveBody(body, terrain, 0.1);
  expect(body.x).toBe(9);
});

it('knows where the floor ends', () => {
  const body = run(createBody(150, 200, size), 60, 1);
  expect(hasFloorAhead(body, terrain, -20)).toBe(true);
  expect(hasFloorAhead(body, terrain, 20)).toBe(false);
});

it('floorAt finds the ground under a place, but not a ceiling far above it', () => {
  expect(floorAt(terrain, 20, 250)).toBe(300);
  expect(floorAt(terrain, 120, 200)).toBe(240); // a platform counts too
  expect(floorAt(terrain, 210, 290)).toBe(300); // inside the wall, its top is higher
  expect(floorAt(terrain, 210, 290, 100)).toBe(200);
  expect(floorAt(terrain, 500, 0)).toBeNull();
});
