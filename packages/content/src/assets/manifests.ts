import { assetManifestSchema, type AssetManifest } from '@aetheria/shared';
import gear from './atlases/gear.json';
import brambleFox from './atlases/bramble-fox.json';
import dropling from './atlases/dropling.json';
import drumToad from './atlases/drum-toad.json';
import elderBramble from './atlases/elder-bramble.json';
import tidewhale from './atlases/tidewhale.json';
import vfxCallers from './atlases/vfx-callers.json';
import harborGuide from './atlases/harbor-guide.json';
import hero from './atlases/hero.json';
import mossbackBoar from './atlases/mossback-boar.json';
import props from './atlases/props.json';
import puddlePuff from './atlases/puddle-puff.json';
import ui from './atlases/ui.json';
import vfx from './atlases/vfx.json';
import vfxBlades from './atlases/vfx-blades.json';
import vfxFinish from './atlases/vfx-finish.json';
import vfxSages from './atlases/vfx-sages.json';
import vfxCallings from './atlases/vfx-callings.json';

/** Every picture of the game, who made it, and whether it is final. Written by the art scripts. */
export const assetManifests = [
  harborGuide,
  hero,
  mossbackBoar,
  brambleFox,
  dropling,
  drumToad,
  elderBramble,
  tidewhale,
  vfxCallers,
  props,
  puddlePuff,
  ui,
  vfx,
  vfxBlades,
  vfxSages,
  vfxFinish,
  vfxCallings,
  ...gear,
].map((manifest): AssetManifest => assetManifestSchema.parse(manifest));
