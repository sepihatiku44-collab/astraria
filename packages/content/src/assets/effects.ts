import { assetManifestSchema, type AssetManifest } from '@astraria/shared';
import icons from './atlases/icons.json';
import archer from './atlases/vfx-archer.json';
import assassin from './atlases/vfx-assassin.json';
import common from './atlases/vfx-common.json';
import mage from './atlases/vfx-mage.json';
import priest from './atlases/vfx-priest.json';
import warrior from './atlases/vfx-warrior.json';

/** Effects that every class uses. Made by "npm run vfx", like the ones below. */
export const commonVfxAssets: AssetManifest = assetManifestSchema.parse(common);

/** One atlas for each class ID. */
export const vfxAssets: Record<string, AssetManifest> = {
  warrior: assetManifestSchema.parse(warrior),
  mage: assetManifestSchema.parse(mage),
  assassin: assetManifestSchema.parse(assassin),
  archer: assetManifestSchema.parse(archer),
  priest: assetManifestSchema.parse(priest),
};

/** Portraits, skill icons and the pictures of the ultimates. Made by "npm run icons". */
export const iconAssets: AssetManifest = assetManifestSchema.parse(icons);
