import { assetManifests } from '@aetheria/content';
import type { SpriteAsset } from '@aetheria/shared';
import type Phaser from 'phaser';
import harborGuide from '../assets/atlases/harbor-guide.json';
import harborGuideUrl from '../assets/atlases/harbor-guide.png';
import props from '../assets/atlases/props.json';
import propsUrl from '../assets/atlases/props.png';
import puddlePuff from '../assets/atlases/puddle-puff.json';
import puddlePuffUrl from '../assets/atlases/puddle-puff.png';
import squire from '../assets/atlases/squire.json';
import squireUrl from '../assets/atlases/squire.png';
import ui from '../assets/atlases/ui.json';
import uiUrl from '../assets/atlases/ui.png';
import vfx from '../assets/atlases/vfx.json';
import vfxUrl from '../assets/atlases/vfx.png';
import groundUrl from '../assets/world/sunhaven-port.png';
import waterUrl from '../assets/world/water.png';
import { expandAtlas, type ShortAtlas } from './atlas-data';

const ATLASES: Record<string, [ShortAtlas, string]> = {
  'harbor-guide': [harborGuide, harborGuideUrl],
  props: [props, propsUrl],
  'puddle-puff': [puddlePuff, puddlePuffUrl],
  squire: [squire, squireUrl],
  ui: [ui, uiUrl],
  vfx: [vfx, vfxUrl],
};
export const GROUND_KEY = 'ground';
export const WATER_KEY = 'water';

/** A still picture or an animation, and the atlas it is in. */
export interface Picture extends SpriteAsset {
  texture: string;
}

const pictures = new Map<string, Picture>(
  assetManifests.flatMap(({ id, sprites }) =>
    sprites.map((sprite) => [sprite.id, { ...sprite, texture: id }] as const),
  ),
);

export function gamePicture(id: string): Picture {
  const picture = pictures.get(id);
  if (!picture) throw new Error(`Unknown picture "${id}"`);
  return picture;
}

/** The name of a frame in its atlas. */
export const frameOf = ({ id }: Picture, index = 0) => `${id}_${index}`;

export function loadPictures(load: Phaser.Loader.LoaderPlugin) {
  for (const [key, [atlas, url]] of Object.entries(ATLASES)) {
    load.atlas(key, url, expandAtlas(atlas));
  }
  load.image(GROUND_KEY, groundUrl);
  load.image(WATER_KEY, waterUrl);
}
