import type { AssetManifest, SpriteAsset } from '@astraria/shared';

function still(
  id: string,
  width: number,
  height: number,
  pivot: SpriteAsset['pivot'] = { x: 0.5, y: 1 },
): SpriteAsset {
  return {
    id,
    width,
    height,
    frames: [id.replaceAll('-', '_')],
    frameRate: null,
    pivot,
    hitboxes: {},
  };
}

function animation(
  id: string,
  width: number,
  height: number,
  frameCount: number,
  frameRate: number,
): SpriteAsset {
  const prefix = id.replaceAll('-', '_');
  const frames = Array.from({ length: frameCount }, (_, index) => `${prefix}_${index}`);
  return { ...still(id, width, height), frames, frameRate };
}

const TOP_LEFT = { x: 0, y: 0 };
const tile = (id: string) => still(id, 16, 16, TOP_LEFT);

export const foundationAssets: AssetManifest = {
  id: 'foundation',
  version: 1,
  license: {
    status: 'original',
    author: 'Astraria project',
    source: 'assets-source/foundation.px.js',
  },
  sprites: [
    still('sky', 32, 512, TOP_LEFT),
    still('hills-far', 480, 130, TOP_LEFT),
    still('hills-near', 480, 120, TOP_LEFT),
    still('island-a', 124, 112),
    still('island-b', 86, 74),
    still('cloud-a', 92, 34),
    still('cloud-b', 60, 24),
    still('oak', 128, 148),
    still('mushroom-big', 48, 46),
    still('mushroom-small', 24, 22),
    still('crystal', 36, 36),
    still('bush', 40, 22),
    still('fence', 48, 20),
    still('flowers', 24, 11),
    animation('grass', 16, 8, 4, 4),
    animation('butterfly', 9, 8, 4, 10),
    ...['top', 'fill'].flatMap((part) => [0, 1, 2].map((n) => tile(`ground-${part}-${n}`))),
    tile('ground-deep'),
    tile('platform-left'),
    tile('platform-mid'),
    tile('platform-right'),
  ],
};
