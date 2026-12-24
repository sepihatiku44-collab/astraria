/** Units are logical pixels. y goes DOWN. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Facing = -1 | 1;

/** Touching edges do not count. */
export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Places a box that is measured from the feet of someone who faces right. */
export function placeBox(box: Box, feet: { x: number; y: number }, facing: Facing): Box {
  const x = facing === 1 ? feet.x + box.x : feet.x - box.x - box.width;
  return { x, y: feet.y + box.y, width: box.width, height: box.height };
}

export function directionTo(from: number, to: number): Facing {
  return to < from ? -1 : 1;
}
