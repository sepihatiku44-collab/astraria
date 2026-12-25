// Draws the light effects: npm run art:vfx. See docs/asset-pipeline.md
import { buildBladeVfx } from '../assets-source/vfx/blades.mjs';
import { buildCallerVfx } from '../assets-source/vfx/callers.mjs';
import { buildCallingVfx } from '../assets-source/vfx/callings.mjs';
import { buildFinishVfx } from '../assets-source/vfx/finish.mjs';
import { buildVfx } from '../assets-source/vfx/index.mjs';
import { buildSageVfx } from '../assets-source/vfx/sages.mjs';
import { saveAtlas } from './save-atlas.mjs';

const only = process.argv[2];
for (const [id, build] of [
  ['vfx', buildVfx],
  ['vfx-callings', buildCallingVfx],
  ['vfx-blades', buildBladeVfx],
  ['vfx-sages', buildSageVfx],
  ['vfx-callers', buildCallerVfx],
  ['vfx-finish', buildFinishVfx],
]) {
  if (only && only !== id) continue;
  const sprites = Object.entries(build()).map(([name, [frames, frameRate, pivot]]) => ({
    id: name,
    frames,
    frameRate: frames.length > 1 ? frameRate : null,
    pivot,
  }));
  saveAtlas({ id, source: 'assets-source/vfx', sprites, width: 2048 });
}
