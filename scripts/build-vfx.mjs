// Draws the effects of the skills: npm run vfx. See assets-source/README.md
import { VFX } from '../assets-source/vfx/index.mjs';
import { saveAtlas } from './save-atlas.mjs';

const only = process.argv[2];
for (const [name, build] of Object.entries(VFX)) {
  if (only && only !== name) continue;
  const effects = Object.entries(build());
  const frames = effects.flatMap(([id, [list]]) =>
    list.map((picture, i) => [`${id}_${i}`, picture]),
  );
  const sprites = effects.map(([id, [list, frameRate, [x, y]]]) => ({
    id,
    width: list[0].width,
    height: list[0].height,
    frames: list.map((_, i) => `${id}_${i}`),
    frameRate,
    pivot: { x, y },
    phases: null,
    hitboxes: {},
  }));
  saveAtlas({ id: `vfx-${name}`, source: 'assets-source/vfx', frames, sprites, width: 2048 });
}
