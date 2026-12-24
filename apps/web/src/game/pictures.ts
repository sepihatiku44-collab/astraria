import { actorAssets, heroAssets, sunleafMeadowAssets } from '@astraria/content';
import type { AssetManifest, SpriteAsset } from '@astraria/shared';
import type Phaser from 'phaser';
import actorsData from '../assets/actors.json';
import actorsUrl from '../assets/actors.png';
import heroesData from '../assets/heroes.json';
import heroesUrl from '../assets/heroes.png';
import meadowData from '../assets/sunleaf-meadow.json';
import meadowUrl from '../assets/sunleaf-meadow.png';

interface Atlas {
  manifest: AssetManifest;
  url: string;
  data: object;
}

const ATLASES: readonly Atlas[] = [
  { manifest: sunleafMeadowAssets, url: meadowUrl, data: meadowData },
  { manifest: actorAssets, url: actorsUrl, data: actorsData },
  { manifest: heroAssets, url: heroesUrl, data: heroesData },
];

export interface Picture extends SpriteAsset {
  /** The Phaser texture that holds the frames. */
  texture: string;
}

/** Actor pictures and map pictures are looked up apart, so their IDs may be the same. */
function index({ id, sprites }: AssetManifest): Map<string, Picture> {
  return new Map(sprites.map((sprite) => [sprite.id, { ...sprite, texture: id }]));
}
const mapPictures = index(sunleafMeadowAssets);
const actorPictures = index(actorAssets);
const heroPictures = index(heroAssets);

function get(pictures: Map<string, Picture>, id: string): Picture {
  const picture = pictures.get(id);
  if (!picture) throw new Error(`Unknown picture "${id}"`);
  return picture;
}
export const mapPicture = (id: string) => get(mapPictures, id);
export const actorPicture = (id: string) => get(actorPictures, id);
export const heroPicture = (id: string) => get(heroPictures, id);

export function frameOf(picture: Picture, frame = 0): string {
  const name = picture.frames[frame];
  if (name === undefined) throw new Error(`"${picture.id}" has no frame ${frame}`);
  return name;
}

export function loadAtlases(loader: Phaser.Loader.LoaderPlugin) {
  for (const { manifest, url, data } of ATLASES) loader.atlas(manifest.id, url, data);
}
