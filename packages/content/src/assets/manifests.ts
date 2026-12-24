import { assetManifestSchema, type AssetManifest } from '@aetheria/shared';
import harborGuide from './atlases/harbor-guide.json';
import props from './atlases/props.json';
import puddlePuff from './atlases/puddle-puff.json';
import squire from './atlases/squire.json';
import ui from './atlases/ui.json';
import vfx from './atlases/vfx.json';

/** Every picture of the game, who made it, and whether it is final. Written by the art scripts. */
export const assetManifests = [harborGuide, props, puddlePuff, squire, ui, vfx].map(
  (manifest): AssetManifest => assetManifestSchema.parse(manifest),
);
