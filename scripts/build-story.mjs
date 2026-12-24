// Draws the people, the captain and the objects of the story: npm run story.
import { drawClip, FOOT_X, FOOT_Y } from '../assets-source/heroes/draw.mjs';
import { crate, questMark, waystone } from '../assets-source/story/objects.mjs';
import * as thornling from '../assets-source/story/thornling.mjs';
import * as mira from '../assets-source/story/warden-mira.mjs';
import { saveAtlas } from './save-atlas.mjs';

const frames = [];
const sprites = [];
/** pivot: the place of the feet in pixels. */
function add(id, pictures, frameRate, [x, y]) {
  const [{ width, height }] = pictures;
  const names = pictures.map((_, i) => `${id}_${i}`);
  frames.push(...pictures.map((picture, i) => [names[i], picture]));
  sprites.push({
    ...{ id, width, height, frames: names, frameRate: pictures.length > 1 ? frameRate : null },
    ...{ pivot: { x: x / width, y: y / height }, phases: null, hitboxes: {} },
  });
}

add('warden-mira-idle', drawClip(mira, mira.clip), 7, [FOOT_X, FOOT_Y]);
for (const [clip, [rate, poses]] of Object.entries(thornling.CLIPS)) {
  add(`thornling-captain-${clip}`, poses.map(thornling.drawThornling), rate, [
    thornling.FOOT_X,
    thornling.FOOT_Y,
  ]);
}
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count));
const hop = [0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 2, 0, 1, 0];
add('supplies', hop.map(crate), 10, [20, 36]);
add('waystone-asleep', [waystone(0, 0)], null, [36, 94]);
add(
  'waystone-awake',
  cycle(8, (phase) => waystone(1, phase)),
  8,
  [36, 94],
);
add('quest-new', [questMark('new')], null, [7, 18]);
add('quest-answer', [questMark('answer')], null, [7, 18]);

saveAtlas({ id: 'story', source: 'assets-source/story', frames, sprites, width: 1024 });
