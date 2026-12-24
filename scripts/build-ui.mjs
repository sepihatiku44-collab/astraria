// Portraits, icons, numbers and signs: npm run ui. Portraits and icons are cut out of the other art.
import * as pella from '../assets-source/chibi/pella.mjs';
import { drawChibi, FOOT_X, FOOT_Y } from '../assets-source/chibi/rig.mjs';
import * as squire from '../assets-source/chibi/squire.mjs';
import { Picture } from '../assets-source/render/picture.mjs';
import { rgb } from '../assets-source/render/paint.mjs';
import { alert, digits, shadow, talk } from '../assets-source/ui/symbols.mjs';
import { buildVfx } from '../assets-source/vfx/index.mjs';
import { saveAtlas } from './save-atlas.mjs';

const PORTRAIT = 34;
const ICON = 30;

/** A plate that is lighter in the middle. */
function plate(size, dark, middle) {
  const picture = new Picture(size, size);
  const [a, b] = [rgb(dark), rgb(middle)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const far = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const mix = Math.max(0, Math.round((1 - far * 0.9) * 5) / 5);
      picture.set(
        x,
        y,
        a.map((value, i) => value + (b[i] - value) * mix),
      );
    }
  }
  return picture;
}

/** Puts a part of a picture on a plate. shrink: so many pixels become one. */
function lay(under, over, left, top, shrink = 1) {
  for (let y = 0; y < under.height; y++) {
    for (let x = 0; x < under.width; x++) {
      const [sx, sy] = [left + x * shrink, top + y * shrink];
      if (sx < 0 || sy < 0 || sx >= over.width || sy >= over.height) continue;
      const at = (Math.floor(sy) * over.width + Math.floor(sx)) * 4;
      if (over.data[at + 3] > 60) under.set(x, y, over.data.subarray(at, at + 3));
    }
  }
  return under;
}

const portrait = (figure, pose, colours) => {
  const picture = drawChibi(figure, 's', { ...figure.clips.idle.pose(0), ...pose });
  return lay(plate(PORTRAIT, ...colours), picture, FOOT_X - PORTRAIT / 2, FOOT_Y - 47);
};

const vfx = buildVfx();
const effect = (id, frame) => vfx[id][0][frame];
const crescent = effect('crescent-ne', 3);
const swing = effect('swing-ne', 2);

const pictures = [
  ['portrait-squire', portrait(squire, { expression: 'smile' }, ['#1c3f5c', '#5cc8c0'])],
  ['portrait-harbor-guide', portrait(pella, { expression: 'talk' }, ['#5c3060', '#f0a08c'])],
  ['icon-crescent-strike', lay(plate(ICON, '#10243c', '#1c6478'), crescent, 78, 20, 2.9)],
  ['icon-sword-swing', lay(plate(ICON, '#3a2148', '#a8506c'), swing, 44, 8, 1.8)],
  ['icon-talk', talk()],
  ['alert', alert()],
  ['shadow', shadow(26, 12)],
  ...digits(),
];
const sprites = pictures.map(([id, picture]) => ({
  id,
  frames: [picture],
  frameRate: null,
  pivot: [0.5, 0.5],
}));
saveAtlas({ id: 'ui', source: 'assets-source/ui', sprites, width: 128 });
