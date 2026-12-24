import { approach, clamp } from '@astraria/game-rules';

const SPEED = 260; // logical pixels per second
const ACCELERATION = 1100;

export interface CameraPan {
  x: number;
  previousX: number; // used to draw smoothly between two steps
  velocity: number;
}

export function createCameraPan(x = 0): CameraPan {
  return { x, previousX: x, velocity: 0 };
}

/** Moves the test camera one step. direction is -1, 0 or 1. */
export function stepCameraPan(
  pan: CameraPan,
  direction: number,
  maxX: number,
  seconds: number,
): CameraPan {
  const velocity = approach(pan.velocity, direction * SPEED, ACCELERATION * seconds);
  const wanted = pan.x + velocity * seconds;
  const x = clamp(wanted, 0, Math.max(0, maxX));
  return { x, previousX: pan.x, velocity: x === wanted ? velocity : 0 };
}
