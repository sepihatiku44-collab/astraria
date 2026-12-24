import { approach, clamp } from '@astraria/game-rules';

/** The player may move this far without moving the camera. */
const DEAD_ZONE_X = 14;
const DEAD_ZONE_Y = 36;
/** Shows more of what is in front of the player. */
const LOOK_AHEAD = 44;
const LOOK_AHEAD_SPEED = 90;
/** Higher = follows more tightly. */
const FOLLOW_X = 9;
const FOLLOW_Y = 6;
/** Where the feet are, from the top of the view. Leaves room for buttons at the bottom. */
const FEET_HEIGHT = 0.7;

/** x, y = top left corner of the view, in logical pixels with fractions. */
export interface FollowCamera {
  x: number;
  y: number;
  lookAhead: number;
}

interface Size {
  width: number;
  height: number;
}

interface Target {
  x: number;
  y: number;
  facing: -1 | 1;
}

function limit(camera: FollowCamera, view: Size, map: Size) {
  camera.x = clamp(camera.x, 0, Math.max(0, map.width - view.width));
  // On a very tall screen the ground stays at the bottom
  camera.y = Math.min(Math.max(camera.y, 0), map.height - view.height);
}

/** Starts directly on the target, for a new run or a respawn. */
export function createFollowCamera(target: Target, view: Size, map: Size): FollowCamera {
  const camera = {
    x: target.x - view.width / 2,
    y: target.y - view.height * FEET_HEIGHT,
    lookAhead: 0,
  };
  limit(camera, view, map);
  return camera;
}

/** Moves the camera. The result does not depend on the frame rate. */
export function stepFollowCamera(
  camera: FollowCamera,
  target: Target,
  view: Size,
  map: Size,
  seconds: number,
  lookAhead: boolean,
): void {
  const wantedLookAhead = lookAhead ? target.facing * LOOK_AHEAD : 0;
  camera.lookAhead = approach(camera.lookAhead, wantedLookAhead, LOOK_AHEAD_SPEED * seconds);

  const follow = (current: number, wanted: number, deadZone: number, strength: number) => {
    const goal = clamp(current, wanted - deadZone, wanted + deadZone);
    return goal + (current - goal) * Math.exp(-strength * seconds);
  };
  const wantedX = target.x + camera.lookAhead - view.width / 2;
  camera.x = follow(camera.x, wantedX, DEAD_ZONE_X, FOLLOW_X);
  camera.y = follow(camera.y, target.y - view.height * FEET_HEIGHT, DEAD_ZONE_Y, FOLLOW_Y);
  limit(camera, view, map);
}
