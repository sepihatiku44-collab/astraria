// Draws the light effects: npm run vfx. See docs/asset-pipeline.md
import { buildVfx } from '../assets-source/vfx/index.mjs';
import { saveAtlas } from './save-atlas.mjs';

const sprites = Object.entries(buildVfx()).map(([id, [frames, frameRate, pivot]]) => ({
  id,
  frames,
  frameRate: frames.length > 1 ? frameRate : null,
  pivot,
}));
saveAtlas({ id: 'vfx', source: 'assets-source/vfx', sprites, width: 2048 });
