import type { SpriteAsset } from '@astraria/shared';

const FOOT = { x: 0.5, y: 1 };

/** IDs use dashes, frames in the atlas use underscores: "mushroom-big" is the frame "mushroom_big". */
export function still(
  id: string,
  width: number,
  height: number,
  pivot: SpriteAsset['pivot'] = FOOT,
): SpriteAsset {
  return {
    id,
    width,
    height,
    frames: [id.replaceAll('-', '_')],
    frameRate: null,
    pivot,
    phases: null,
    hitboxes: {},
  };
}

export function animation(
  id: string,
  width: number,
  height: number,
  frameCount: number,
  frameRate: number,
  pivot: SpriteAsset['pivot'] = FOOT,
): SpriteAsset {
  const prefix = id.replaceAll('-', '_');
  const frames = Array.from({ length: frameCount }, (_, index) => `${prefix}_${index}`);
  return { ...still(id, width, height, pivot), frames, frameRate };
}
