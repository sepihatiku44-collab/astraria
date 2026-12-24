import type { Box } from './geometry';

export const GRAVITY = 980;
export const MAX_FALL_SPEED = 460;
/** Smaller than any real gap. Absorbs rounding errors. */
const EPSILON = 0.001;

/** x, y = the middle of the feet. */
export interface Body {
  x: number;
  y: number;
  /** Position one step ago, used to draw smoothly between steps. */
  previousX: number;
  previousY: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
}

export interface Terrain {
  width: number;
  height: number;
  solids: readonly Box[];
  oneWayPlatforms: readonly Box[];
}

export function createBody(x: number, y: number, size: { width: number; height: number }): Body {
  return {
    x,
    y,
    previousX: x,
    previousY: y,
    vx: 0,
    vy: 0,
    width: size.width,
    height: size.height,
    grounded: true,
  };
}

export function bodyBox(body: Body): Box {
  return {
    x: body.x - body.width / 2,
    y: body.y - body.height,
    width: body.width,
    height: body.height,
  };
}

const sharesColumn = (body: Body, box: Box) =>
  body.x - body.width / 2 < box.x + box.width - EPSILON &&
  body.x + body.width / 2 > box.x + EPSILON;

/**
 * Moves a body for one step and stops it at terrain.
 * It looks at the whole path, not only at the end of it, so nothing falls through the ground at any
 * speed or frame rate. Returns true when it ran into a wall.
 */
export function moveBody(body: Body, terrain: Terrain, seconds: number): boolean {
  body.previousX = body.x;
  body.previousY = body.y;
  const hitWall = moveSideways(body, terrain, body.vx * seconds);
  // The average of the old and new speed makes jumps equally high at every step length
  const oldSpeed = body.vy;
  body.vy = Math.min(oldSpeed + GRAVITY * seconds, MAX_FALL_SPEED);
  const distance = ((oldSpeed + body.vy) / 2) * seconds;
  if (distance < 0) moveUp(body, terrain, distance);
  else moveDown(body, terrain, distance);
  return hitWall;
}

function moveSideways(body: Body, terrain: Terrain, distance: number): boolean {
  if (distance === 0) return false;
  const half = body.width / 2;
  const top = body.y - body.height;
  let limit = distance > 0 ? terrain.width - half : half;
  for (const solid of terrain.solids) {
    if (solid.y >= body.y - EPSILON || solid.y + solid.height <= top + EPSILON) continue;
    if (distance > 0 && solid.x >= body.x + half - EPSILON) {
      limit = Math.min(limit, solid.x - half);
    } else if (distance < 0 && solid.x + solid.width <= body.x - half + EPSILON) {
      limit = Math.max(limit, solid.x + solid.width + half);
    }
  }
  const wanted = body.x + distance;
  const blocked = distance > 0 ? wanted > limit : wanted < limit;
  body.x = blocked ? limit : wanted;
  if (blocked) body.vx = 0;
  return blocked;
}

function moveUp(body: Body, terrain: Terrain, distance: number): void {
  const top = body.y - body.height;
  let limit = -Infinity;
  for (const solid of terrain.solids) {
    const bottom = solid.y + solid.height;
    if (bottom <= top + EPSILON && sharesColumn(body, solid)) limit = Math.max(limit, bottom);
  }
  body.grounded = false;
  if (top + distance < limit) {
    body.y = limit + body.height;
    body.vy = 0;
  } else {
    body.y += distance;
  }
}

function moveDown(body: Body, terrain: Terrain, distance: number): void {
  let floor = Infinity;
  for (const list of [terrain.solids, terrain.oneWayPlatforms]) {
    for (const box of list) {
      if (box.y >= body.y - EPSILON && sharesColumn(body, box)) floor = Math.min(floor, box.y);
    }
  }
  body.grounded = body.y + distance >= floor - EPSILON;
  if (body.grounded) {
    body.y = floor;
    body.vy = 0;
  } else {
    body.y += distance;
  }
}

/** Lets a body fall through the one-way platform it stands on. Solid ground says no. */
export function dropThrough(body: Body, terrain: Terrain): boolean {
  const under = (box: Box) => Math.abs(box.y - body.y) <= EPSILON && sharesColumn(body, box);
  if (!body.grounded || terrain.solids.some(under) || !terrain.oneWayPlatforms.some(under)) {
    return false;
  }
  body.y += EPSILON * 4;
  body.grounded = false;
  return true;
}

/**
 * The ground at x for something that starts at y. Ground that is up to "above" pixels higher counts
 * too. null = nothing but a hole.
 */
export function floorAt(terrain: Terrain, x: number, y: number, above = 0): number | null {
  let floor = Infinity;
  for (const list of [terrain.solids, terrain.oneWayPlatforms]) {
    for (const box of list) {
      const under = x >= box.x && x < box.x + box.width && box.y >= y - above;
      if (under) floor = Math.min(floor, box.y);
    }
  }
  return floor === Infinity ? null : floor;
}

/** Is there something to stand on this far in front? Keeps enemies from walking off edges. */
export function hasFloorAhead(body: Body, terrain: Terrain, distance: number): boolean {
  const x = body.x + distance;
  const under = (box: Box) =>
    x > box.x && x < box.x + box.width && box.y >= body.y - EPSILON && box.y <= body.y + 2;
  return terrain.solids.some(under) || terrain.oneWayPlatforms.some(under);
}
