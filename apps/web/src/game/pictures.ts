import {
  actorAssets,
  commonVfxAssets,
  heroAssets,
  storyAssets,
  sunleafMeadowAssets,
  vfxAssets,
} from '@astraria/content';
import type { AssetManifest, SpriteAsset } from '@astraria/shared';
import type Phaser from 'phaser';
import actorsData from '../assets/actors.json';
import actorsUrl from '../assets/actors.png';
import meadowData from '../assets/sunleaf-meadow.json';
import meadowUrl from '../assets/sunleaf-meadow.png';
import { expandAtlas, type ShortAtlas } from './atlas-data';

const urls = import.meta.glob<string>('../assets/atlases/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const places = import.meta.glob<ShortAtlas>('../assets/atlases/*.json', {
  eager: true,
  import: 'default',
});

interface AtlasFile {
  id: string;
  url: string;
  data: object;
}

function generated({ id }: AssetManifest): AtlasFile {
  const url = urls[`../assets/atlases/${id}.png`];
  const data = places[`../assets/atlases/${id}.json`];
  if (!url || !data) throw new Error(`No files for the atlas "${id}"`);
  return { id, url, data: expandAtlas(data) };
}

export interface Picture extends SpriteAsset {
  /** The Phaser texture that holds the frames. */
  texture: string;
}

function index(...manifests: AssetManifest[]): Map<string, Picture> {
  return new Map(
    manifests.flatMap(({ id, sprites }) =>
      sprites.map((sprite) => [sprite.id, { ...sprite, texture: id }] as const),
    ),
  );
}
/** Map pictures are looked up apart from everything else, so their IDs may be the same. */
const mapPictures = index(sunleafMeadowAssets);
const gameManifests = [
  actorAssets,
  commonVfxAssets,
  storyAssets,
  ...Object.values(heroAssets),
  ...Object.values(vfxAssets),
];
const gamePictures = index(...gameManifests);
/** Enemies, heroes and effects together, for the animations. */
export const gameSprites: readonly SpriteAsset[] = [...gamePictures.values()];

function get(pictures: Map<string, Picture>, id: string): Picture {
  const picture = pictures.get(id);
  if (!picture) throw new Error(`Unknown picture "${id}"`);
  return picture;
}
export const mapPicture = (id: string) => get(mapPictures, id);
export const gamePicture = (id: string) => get(gamePictures, id);

export function frameOf(picture: Picture, frame = 0): string {
  const name = picture.frames[frame];
  if (name === undefined) throw new Error(`"${picture.id}" has no frame ${frame}`);
  return name;
}

/** What the title and every fight need. */
export function loadFirstAtlases(loader: Phaser.Loader.LoaderPlugin) {
  loader.atlas(sunleafMeadowAssets.id, meadowUrl, meadowData);
  loader.atlas(actorAssets.id, actorsUrl, actorsData);
  for (const manifest of [commonVfxAssets, storyAssets, ...Object.values(heroAssets)]) {
    const { id, url, data } = generated(manifest);
    loader.atlas(id, url, data);
  }
}

/** The effects of one class are large, so they are only loaded when it is chosen. */
export function loadClassAtlas(scene: Phaser.Scene, classId: string): Promise<void> {
  const manifest = vfxAssets[classId];
  if (!manifest) return Promise.reject(new Error(`No effects for the class "${classId}"`));
  if (scene.textures.exists(manifest.id)) return Promise.resolve();
  const { id, url, data } = generated(manifest);
  const { load, textures } = scene;
  return new Promise((resolve, reject) => {
    const onLoad = () => {
      load.off('loaderror', onError);
      resolve();
    };
    const onError = (file: { key: string }) => {
      if (file.key !== id) return;
      load.off('loaderror', onError);
      textures.off(`addtexture-${id}`, onLoad);
      reject(new Error(`Could not load "${id}"`));
    };
    textures.once(`addtexture-${id}`, onLoad);
    load.on('loaderror', onError);
    load.atlas(id, url, data);
    if (!load.isLoading()) load.start();
  });
}

/** Leaves only the effects of this class in the memory of the graphics card. */
export function forgetOtherClasses(scene: Phaser.Scene, classId: string) {
  for (const [id, manifest] of Object.entries(vfxAssets)) {
    if (id !== classId && scene.textures.exists(manifest.id)) scene.textures.remove(manifest.id);
  }
}
