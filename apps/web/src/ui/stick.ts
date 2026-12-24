import type { Action } from '../settings/settings';

export const STICK_RADIUS = 52;
const DEAD_ZONE = 12;
/** The finger must point clearly down, so a sloppy run does not turn a jump into a drop. */
const DOWN_SLOPE = 1.4;

export interface Stick {
  /** Where the knob is drawn, inside the ring. */
  x: number;
  y: number;
  actions: readonly Extract<Action, 'left' | 'right' | 'down'>[];
}

/** Reads a floating joystick. dx, dy = how far the finger moved from where it touched first. */
export function readStick(dx: number, dy: number): Stick {
  const distance = Math.hypot(dx, dy);
  const scale = distance > STICK_RADIUS ? STICK_RADIUS / distance : 1;
  const x = dx * scale;
  const y = dy * scale;
  if (dy > DEAD_ZONE * 2 && dy > Math.abs(dx) * DOWN_SLOPE) return { x, y, actions: ['down'] };
  if (Math.abs(dx) < DEAD_ZONE) return { x, y, actions: [] };
  return { x, y, actions: [dx < 0 ? 'left' : 'right'] };
}
