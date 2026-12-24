import { assetManifestSchema, type AssetManifest, type SpriteAsset } from '@astraria/shared';
import archer from './atlases/hero-archer.json';
import assassin from './atlases/hero-assassin.json';
import mage from './atlases/hero-mage.json';
import priest from './atlases/hero-priest.json';
import warrior from './atlases/hero-warrior.json';

/**
 * Where the attacks of the heroes hit, for each picture. Measured from the feet of someone who
 * faces right: x goes forward, y goes DOWN. A hero is about 60 pixels tall.
 */
const HITBOXES: Record<string, SpriteAsset['hitboxes']> = {
  'warrior-slash-1': { 'warrior-slash-1': { x: -4, y: -62, width: 72, height: 60 } },
  'warrior-slash-2': { 'warrior-slash-2': { x: -4, y: -70, width: 74, height: 66 } },
  'warrior-slash-3': { 'warrior-slash-3': { x: -8, y: -84, width: 88, height: 86 } },
  'warrior-cleave': {
    'warrior-cleave': { x: -92, y: -66, width: 184, height: 68 },
    'warrior-cleave-burst': { x: -80, y: -120, width: 230, height: 124 },
  },
  'warrior-stormfall': {
    'warrior-storm-bolt': { x: -150, y: -200, width: 330, height: 236 },
    'warrior-storm-slam': { x: -170, y: -210, width: 370, height: 246 },
  },
  'mage-bolt-1': { 'mage-bolt': { x: 14, y: -46, width: 30, height: 38 } },
  'mage-bolt-3': { 'mage-orb': { x: 14, y: -56, width: 46, height: 52 } },
  'mage-frost-ring': {
    'mage-frost': { x: -76, y: -72, width: 152, height: 78 },
    'mage-frost-wide': { x: -132, y: -84, width: 264, height: 96 },
    'mage-frost-shatter': { x: -150, y: -96, width: 300, height: 110 },
  },
  'mage-falling-star': {
    'mage-meteor': { x: -60, y: -200, width: 310, height: 236 },
    'mage-star': { x: -80, y: -210, width: 350, height: 250 },
  },
  'assassin-fang-1': { 'assassin-fang-1': { x: -4, y: -60, width: 64, height: 56 } },
  'assassin-fang-2': { 'assassin-fang-2': { x: -4, y: -64, width: 64, height: 60 } },
  'assassin-fang-3': { 'assassin-fang-3': { x: -6, y: -76, width: 80, height: 78 } },
  'assassin-twin-fang': { 'assassin-twin-fang': { x: -34, y: -66, width: 116, height: 68 } },
  'assassin-petal-waltz': {
    'assassin-petal-cut': { x: -150, y: -160, width: 300, height: 196 },
    'assassin-petal-bloom': { x: -170, y: -180, width: 340, height: 216 },
  },
  'archer-shot-1': { 'archer-arrow': { x: 10, y: -44, width: 40, height: 36 } },
  'archer-shot-3': { 'archer-strong-arrow': { x: 10, y: -50, width: 50, height: 44 } },
  'archer-piercing-arrow': { 'archer-beam': { x: 6, y: -62, width: 344, height: 52 } },
  'archer-spirit-falcon': {
    'archer-arrow-rain': { x: 0, y: -190, width: 300, height: 226 },
    'archer-falcon-dive': { x: 10, y: -200, width: 330, height: 240 },
  },
  'priest-spark-1': { 'priest-spark': { x: 14, y: -46, width: 26, height: 38 } },
  'priest-spark-3': { 'priest-blossom': { x: 14, y: -56, width: 44, height: 52 } },
  'priest-radiant-pulse': {
    'priest-pulse': { x: -80, y: -76, width: 160, height: 82 },
    'priest-pulse-wide': { x: -146, y: -90, width: 292, height: 104 },
  },
  'priest-lotus-sanctuary': {
    'priest-lotus-light': { x: -140, y: -150, width: 280, height: 186 },
    'priest-lotus-bloom': { x: -170, y: -190, width: 340, height: 230 },
  },
};

/** The pictures come from "npm run heroes", the places of the hits from the list above. */
function hero(json: unknown): AssetManifest {
  const manifest = assetManifestSchema.parse(json);
  const sprites = manifest.sprites.map((sprite) => ({
    ...sprite,
    hitboxes: HITBOXES[sprite.id] ?? {},
  }));
  return { ...manifest, sprites };
}

/** One atlas for each class ID. */
export const heroAssets: Record<string, AssetManifest> = {
  warrior: hero(warrior),
  mage: hero(mage),
  assassin: hero(assassin),
  archer: hero(archer),
  priest: hero(priest),
};
