import { GROUND, type GroundCode, type MapDefinition, type PropDefinition } from '@aetheria/shared';
import { directionTo, distanceBetween, overlaps, type Box, type Point } from './geometry';

/** Everything that stops feet. Built once for each map. */
export interface Obstacles {
  width: number;
  height: number;
  /** All solids that touch the tile with this number, so only a few are ever compared. */
  byTile: Box[][];
  columns: number;
  tileSize: number;
}

export function createObstacles(
  map: MapDefinition,
  props: ReadonlyMap<string, PropDefinition>,
  more: readonly Box[] = [],
): Obstacles {
  const { ground, tileSize } = map;
  const columns = ground[0]?.length ?? 0;
  const obstacles: Obstacles = {
    width: columns * tileSize,
    height: ground.length * tileSize,
    byTile: Array.from({ length: columns * ground.length }, () => []),
    columns,
    tileSize,
  };
  const add = (box: Box) => {
    for (const tile of tilesOf(obstacles, box)) obstacles.byTile[tile]?.push(box);
  };
  ground.forEach((row, y) =>
    [...row].forEach((code, x) => {
      if (!GROUND[code as GroundCode].solid) return;
      add({ x: x * tileSize, y: y * tileSize, width: tileSize, height: tileSize });
    }),
  );
  for (const { propId, x, y } of map.props) {
    const prop = props.get(propId);
    if (!prop) throw new Error(`Unknown prop "${propId}" on ${map.id}`);
    for (const solid of prop.solids) add({ ...solid, x: x + solid.x, y: y + solid.y });
  }
  more.forEach(add);
  return obstacles;
}

function tilesOf({ columns, tileSize, byTile }: Obstacles, box: Box): number[] {
  const rows = byTile.length / columns;
  const first = (value: number) => Math.max(0, Math.floor(value / tileSize));
  const last = (value: number, count: number) =>
    Math.min(count - 1, Math.ceil(value / tileSize) - 1);
  const tiles: number[] = [];
  for (let y = first(box.y); y <= last(box.y + box.height, rows); y++) {
    for (let x = first(box.x); x <= last(box.x + box.width, columns); x++) {
      tiles.push(y * columns + x);
    }
  }
  return tiles;
}

/** Feet are wider than deep, because the camera looks down from the front. */
export function feetOf({ x, y }: Point, radius: number): Box {
  const height = radius * 1.4;
  return { x: x - radius, y: y - height / 2, width: radius * 2, height };
}

export function isBlocked(obstacles: Obstacles, position: Point, radius: number): boolean {
  const feet = feetOf(position, radius);
  if (feet.x < 0 || feet.y < 0) return true;
  if (feet.x + feet.width > obstacles.width || feet.y + feet.height > obstacles.height) return true;
  return tilesOf(obstacles, feet).some((tile) =>
    obstacles.byTile[tile]?.some((box) => overlaps(feet, box)),
  );
}

/** Longer ways are cut into pieces, so nothing jumps through a thin wall. */
const LONGEST_STEP = 4;

/**
 * Moves someone and slides along walls. Returns false when they could not move at all although
 * they wanted to.
 */
export function moveBody(
  obstacles: Obstacles,
  position: Point,
  radius: number,
  dx: number,
  dy: number,
): boolean {
  const pieces = Math.max(1, Math.ceil(Math.hypot(dx, dy) / LONGEST_STEP));
  let moved = dx === 0 && dy === 0;
  for (let i = 0; i < pieces; i++) {
    for (const [stepX, stepY] of [
      [dx / pieces, 0],
      [0, dy / pieces],
    ] as const) {
      if (stepX === 0 && stepY === 0) continue;
      const next = { x: position.x + stepX, y: position.y + stepY };
      if (isBlocked(obstacles, next, radius)) continue;
      position.x = next.x;
      position.y = next.y;
      moved = true;
    }
  }
  return moved;
}

/** Turns away a little when something is in the way, so corners do not stop anyone. */
const TURNS = [0, 0.7, -0.7, 1.3, -1.3];

/** One step on the way to a goal, for everybody who walks without a player. */
export function walkTo(
  obstacles: Obstacles,
  body: { position: Point; facing: Point; stuckMs: number },
  radius: number,
  goal: Point,
  speed: number,
  ms: number,
) {
  const { position } = body;
  const left = distanceBetween(position, goal);
  if (left < 0.5) return;
  const way = Math.min(left, (speed * ms) / 1000);
  if (way === 0) return;
  const { x, y } = directionTo(position, goal);
  for (const turn of TURNS) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const next = { x: x * cos - y * sin, y: x * sin + y * cos };
    const ahead = { x: position.x + next.x * way, y: position.y + next.y * way };
    if (isBlocked(obstacles, ahead, radius)) continue;
    Object.assign(position, ahead);
    body.facing = next;
    if (turn === 0) body.stuckMs = Math.max(0, body.stuckMs - ms);
    else body.stuckMs += ms * 0.5;
    return;
  }
  body.stuckMs += ms;
}
