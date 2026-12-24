// Small creatures: a place around the body (x = its right hand side, y = up, z = the way it looks) is
// turned into a place in the picture, for each of the eight directions.
export { DIRECTIONS } from '../hero/rig.mjs';
import { DIRECTIONS } from '../hero/rig.mjs';

/** Every frame has this size, with the feet at this place. */
export const [WIDTH, HEIGHT, FOOT_X, FOOT_Y] = [96, 84, 48, 66];
const DEPTH = 0.55;
const RISE = 0.94;
const TAU = Math.PI * 2;

/** Turns places around the body into places in the picture. */
export function viewOf(direction) {
  const angle = (DIRECTIONS.indexOf(direction) * TAU) / 8;
  const [fx, fy] = [Math.cos(angle), Math.sin(angle)];
  const ground = (x, z) => [-fy * x + fx * z, fx * x + fy * z];
  return {
    fx,
    fy,
    at: ([x, y, z]) => {
      const [gx, gy] = ground(x, z);
      return [gx, gy * DEPTH - y * RISE];
    },
    /** Bigger = nearer to the camera. */
    near: ([x, , z]) => ground(x, z)[1],
  };
}
