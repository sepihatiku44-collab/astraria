/** Units are logical pixels. y goes DOWN, towards the camera. */
export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  width: number;
  height: number;
}

/** Touching edges do not count. */
export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** The camera looks down at an angle: circles on the ground are drawn this flat. */
export const GROUND_SQUASH = 0.74;

export const distanceBetween = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** How far it is on the ground. What an attack covers looks the same as what it hits. */
export const groundDistance = (a: Point, b: Point) =>
  Math.hypot(b.x - a.x, (b.y - a.y) / GROUND_SQUASH);

/** Never longer than 1, so walking diagonally is not faster. A joystick may be shorter. */
export function limitToOne({ x, y }: Point): Point {
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

/** The way from a to b with length 1. {0, 0} when they are at the same place. */
export function directionTo(a: Point, b: Point): Point {
  const length = distanceBetween(a, b);
  return length === 0 ? { x: 0, y: 0 } : { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}

/** The eight ways to look. They are also the names of the pictures. */
export const DIRECTIONS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** The nearest of the eight directions. */
export function directionOf({ x, y }: Point): Direction {
  const step = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  return DIRECTIONS[(step + 8) % 8] ?? 's';
}

export const vectorOf = (direction: Direction): Point => {
  const angle = (DIRECTIONS.indexOf(direction) * Math.PI) / 4;
  return { x: Math.cos(angle), y: Math.sin(angle) };
};

/** Is a circle on the ground inside an arc? facing has length 1. The arc begins at center and is reach long. */
export function isInArc(
  center: Point,
  facing: Point,
  reach: number,
  arcDegrees: number,
  target: Point,
  targetRadius: number,
): boolean {
  const far = groundDistance(center, target);
  if (far > reach + targetRadius) return false;
  if (far <= targetRadius) return true; // it stands on the center
  const way = { x: target.x - center.x, y: (target.y - center.y) / GROUND_SQUASH };
  const cos = (way.x * facing.x + way.y * facing.y) / far;
  const angle = Math.acos(Math.min(1, Math.max(-1, cos)));
  // The edge of the circle counts, not only its middle
  return angle <= (arcDegrees * Math.PI) / 360 + Math.asin(Math.min(1, targetRadius / far));
}
