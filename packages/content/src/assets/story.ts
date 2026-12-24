import { assetManifestSchema, type AssetManifest } from '@astraria/shared';
import story from './atlases/story.json';

const manifest = assetManifestSchema.parse(story);

/** People, the captain and the objects of quests. Made by "npm run story". */
export const storyAssets: AssetManifest = {
  ...manifest,
  sprites: manifest.sprites.map((sprite) =>
    sprite.id === 'thornling-captain-attack'
      ? { ...sprite, hitboxes: { 'thornling-slam': { x: 2, y: -58, width: 76, height: 58 } } }
      : sprite,
  ),
};
