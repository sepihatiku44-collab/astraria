export const STICK_RADIUS = 50;
const DEAD_ZONE = 9;
/** From here on the hero runs with full speed, so the thumb does not have to reach the edge. */
const FULL_AT = 34;

export interface Stick {
  /** Where the knob is drawn, inside the ring. */
  x: number;
  y: number;
  /** What the player wants: -1 to 1 in both ways, never longer than 1. */
  moveX: number;
  moveY: number;
}

/** Reads a floating joystick. dx, dy = how far the finger moved from where it touched first. */
export function readStick(dx: number, dy: number): Stick {
  const distance = Math.hypot(dx, dy);
  const scale = distance > STICK_RADIUS ? STICK_RADIUS / distance : 1;
  const knob = { x: dx * scale, y: dy * scale };
  if (distance < DEAD_ZONE) return { ...knob, moveX: 0, moveY: 0 };
  const speed = Math.min(1, Math.max(0.35, distance / FULL_AT));
  return { ...knob, moveX: (dx / distance) * speed, moveY: (dy / distance) * speed };
}
