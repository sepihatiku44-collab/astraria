import { assetManifests, startContent } from '@aetheria/content';
import type { SpriteAsset } from '@aetheria/shared';
import type Phaser from 'phaser';
import brambleFox from '../assets/atlases/bramble-fox.json';
import brambleFoxUrl from '../assets/atlases/bramble-fox.png';
import dropling from '../assets/atlases/dropling.json';
import droplingUrl from '../assets/atlases/dropling.png';
import drumToad from '../assets/atlases/drum-toad.json';
import drumToadUrl from '../assets/atlases/drum-toad.png';
import elderBramble from '../assets/atlases/elder-bramble.json';
import elderBrambleUrl from '../assets/atlases/elder-bramble.png';
import tidewhale from '../assets/atlases/tidewhale.json';
import tidewhaleUrl from '../assets/atlases/tidewhale.png';
import vfxCallers from '../assets/atlases/vfx-callers.json';
import vfxCallersUrl from '../assets/atlases/vfx-callers.png';
import harborGuide from '../assets/atlases/harbor-guide.json';
import harborGuideUrl from '../assets/atlases/harbor-guide.png';
import hero from '../assets/atlases/hero.json';
import heroUrl from '../assets/atlases/hero.png';
import mossbackBoar from '../assets/atlases/mossback-boar.json';
import mossbackBoarUrl from '../assets/atlases/mossback-boar.png';
import props from '../assets/atlases/props.json';
import propsUrl from '../assets/atlases/props.png';
import puddlePuff from '../assets/atlases/puddle-puff.json';
import puddlePuffUrl from '../assets/atlases/puddle-puff.png';
import ui from '../assets/atlases/ui.json';
import uiUrl from '../assets/atlases/ui.png';
import vfx from '../assets/atlases/vfx.json';
import vfxUrl from '../assets/atlases/vfx.png';
import vfxBlades from '../assets/atlases/vfx-blades.json';
import vfxBladesUrl from '../assets/atlases/vfx-blades.png';
import vfxFinish from '../assets/atlases/vfx-finish.json';
import vfxFinishUrl from '../assets/atlases/vfx-finish.png';
import vfxSages from '../assets/atlases/vfx-sages.json';
import vfxSagesUrl from '../assets/atlases/vfx-sages.png';
import vfxCallings from '../assets/atlases/vfx-callings.json';
import vfxCallingsUrl from '../assets/atlases/vfx-callings.png';
import clovermeadowUrl from '../assets/world/clovermeadow.png';
import sunhavenPortUrl from '../assets/world/sunhaven-port.png';
import waterUrl from '../assets/world/water.png';
import { expandAtlas, type ShortAtlas } from './atlas-data';
import type { Moment } from './clip-clock';

const ATLASES: Record<string, [ShortAtlas, string]> = {
  'harbor-guide': [harborGuide, harborGuideUrl],
  hero: [hero, heroUrl],
  'mossback-boar': [mossbackBoar, mossbackBoarUrl],
  props: [props, propsUrl],
  'puddle-puff': [puddlePuff, puddlePuffUrl],
  ui: [ui, uiUrl],
  'bramble-fox': [brambleFox, brambleFoxUrl],
  dropling: [dropling, droplingUrl],
  'drum-toad': [drumToad, drumToadUrl],
  'elder-bramble': [elderBramble, elderBrambleUrl],
  tidewhale: [tidewhale, tidewhaleUrl],
  'vfx-callers': [vfxCallers, vfxCallersUrl],
  vfx: [vfx, vfxUrl],
  'vfx-callings': [vfxCallings, vfxCallingsUrl],
  'vfx-blades': [vfxBlades, vfxBladesUrl],
  'vfx-sages': [vfxSages, vfxSagesUrl],
  'vfx-finish': [vfxFinish, vfxFinishUrl],
};
/** The painted ground of each map. */
const GROUNDS: Record<string, string> = {
  'sunhaven-port': sunhavenPortUrl,
  clovermeadow: clovermeadowUrl,
};
export const groundKey = (mapId: string) => `ground-${mapId}`;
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

export const hasPicture = (id: string) => pictures.has(id);

/** The name of a frame in its atlas. */
export const frameOf = ({ id }: Picture, index = 0) => `${id}_${index}`;

/** Which atlas has a layer of a rig. Most gear has no layer behind the body. */
const layerTextures = new Map(
  assetManifests.flatMap(({ id, layers }) => layers.map((layer) => [layer, id] as const)),
);
export const layerTexture = (sprite: string) => layerTextures.get(sprite);
export const layerFrame = (sprite: string, { clip, direction, frame }: Moment) =>
  `${sprite}-${clip}-${direction}_${frame}`;

// Gear is loaded when somebody wears it: there will be far more of it than one visit needs
const GEAR = '../assets/atlases/gear/';
const gearPictures = import.meta.glob<string>('../assets/atlases/gear/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});
const gearPlaces = import.meta.glob<ShortAtlas>('../assets/atlases/gear/*.json', {
  import: 'default',
});

const atlases = new Map(
  Object.entries(ATLASES).map(([id, [atlas]]) => [id, expandAtlas(atlas)] as const),
);
/** Where everything is in a loaded atlas. */
export const atlasOf = (id: string) => atlases.get(id);

/** Gear, faces and hair: everything that is loaded by itself. */
export const hasGear = (scene: Phaser.Scene, id: string) => scene.textures.exists(id);

/** Resolves when everything is there, or could not be loaded. Then the gear is just not seen. */
export async function loadGear(scene: Phaser.Scene, ids: readonly string[]): Promise<void> {
  const places = await Promise.all(
    ids.map((id) => gearPlaces[`${GEAR}${id}.json`]?.().catch(() => undefined)),
  );
  ids.forEach((id, index) => {
    const url = gearPictures[`${GEAR}${id}.png`];
    const place = places[index];
    if (!url || !place || hasGear(scene, id)) return;
    const atlas = expandAtlas(place);
    atlases.set(id, atlas);
    scene.load.atlas(id, url, atlas);
  });
  const missing = new Set(ids.filter((id) => !hasGear(scene, id)));
  if (missing.size === 0) return;
  if (scene.load.list.size === 0 && scene.load.inflight.size === 0) return;
  // Only these count: other gear may be loading at the same time
  await new Promise<void>((resolve) => {
    const done = () => {
      scene.textures.off('addtexture', added);
      scene.load.off('complete', done);
      resolve();
    };
    const added = (key: string) => {
      missing.delete(key);
      if (missing.size === 0) done();
    };
    scene.textures.on('addtexture', added);
    scene.load.on('complete', done);
    if (!scene.load.isLoading()) scene.load.start();
  });
}

/** What each kind of hero wears at first, and their head. */
export const wornAtFirst = startContent.heroes.map(({ startGear, look }) => [
  ...Object.values(startGear),
  ...[look.face, look.hair],
]);
/** The first kind of hero stands behind the title. */
export const startGearIds = wornAtFirst[0] ?? [];

export function loadPictures(load: Phaser.Loader.LoaderPlugin) {
  for (const [key, [atlas, url]] of Object.entries(ATLASES)) {
    load.atlas(key, url, expandAtlas(atlas));
  }
  for (const [mapId, url] of Object.entries(GROUNDS)) load.image(groundKey(mapId), url);
  load.image(WATER_KEY, waterUrl);
}
