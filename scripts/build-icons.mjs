// Pictures for the menus and the HUD, taken from the heroes and the effects: npm run icons.
import { drawClip, FOOT_X, FOOT_Y, HEROES, loadHero } from '../assets-source/heroes/draw.mjs';
import { ELEMENTS, Energy } from '../assets-source/render/energy.mjs';
import { Picture } from '../assets-source/render/picture.mjs';
import { VFX } from '../assets-source/vfx/index.mjs';
import { potion } from '../assets-source/story/objects.mjs';
import { symbol, SYMBOLS } from '../assets-source/story/symbols.mjs';
import * as mira from '../assets-source/story/warden-mira.mjs';
import { saveAtlas } from './save-atlas.mjs';

const ICON = 32;
const PORTRAIT = 36;
/** Head and shoulders, for the band that slides in when an ultimate begins. */
const CUT_IN = { width: 116, height: 40 };

/** class: element, clip, frame and first row of the cut-in, and icon: [effect, frame, centre x, y, size]. */
const PICTURES = {
  warrior: {
    element: 'storm',
    cutIn: ['stormfall', 5, 12],
    icons: {
      attack: ['warrior-arc-3', 1, 0.62, 0.42, 120],
      cleave: ['warrior-whirl-a', 1, 0.5, 0.5, 178],
      stormfall: ['storm-bolt-a', 1, 0.5, 0.78, 112],
    },
  },
  mage: {
    element: 'arcane',
    cutIn: ['falling-star', 5, 15],
    icons: {
      attack: ['arcane-orb', 1, 0.62, 0.5, 60],
      'frost-ring': ['frost-crystal-a', 3, 0.5, 0.5, 104],
      'falling-star': ['fire-star', 1, 0.62, 0.62, 146],
    },
  },
  assassin: {
    element: 'petal',
    cutIn: ['petal-waltz', 10, 0],
    icons: {
      attack: ['petal-arc-1', 1, 0.6, 0.45, 104],
      'twin-fang': ['petal-arc-4', 2, 0.6, 0.5, 124],
      'petal-waltz': ['petal-burst', 4, 0.5, 0.58, 170],
    },
  },
  archer: {
    element: 'wind',
    cutIn: ['spirit-falcon', 7, 11],
    icons: {
      attack: ['wind-arrow-up', 0, 0.5, 0.5, 72],
      'piercing-arrow': ['wind-beam', 2, 0.86, 0.5, 92],
      'spirit-falcon': ['wind-falcon', 1, 0.52, 0.44, 136],
    },
  },
  priest: {
    element: 'bloom',
    cutIn: ['lotus-sanctuary', 6, 0],
    icons: {
      attack: ['bloom-spark', 1, 0.68, 0.5, 40],
      'radiant-pulse': ['bloom-rays', 0, 0.5, 0.5, 150],
      'lotus-sanctuary': ['bloom-lotus', 7, 0.5, 0.56, 206],
    },
  },
};

/** Dark in the corners, lighter in the middle, in the colours of the element. */
function plate(size, [dark, middle]) {
  const picture = new Picture(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const far = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const mix = Math.max(0, Math.min(1, Math.round((1 - far * 0.9) * 5) / 5));
      picture.set(
        x,
        y,
        dark.map((value, i) => value * 0.8 + (middle[i] - value) * mix * 0.75),
      );
    }
  }
  return picture;
}

/** Lays a part of an effect on a plate, made smaller. Light adds up, like in the game. */
function icon(effect, [cx, cy, size], element) {
  const out = plate(ICON, ELEMENTS[element]);
  const step = size / ICON;
  for (let y = 0; y < ICON; y++) {
    for (let x = 0; x < ICON; x++) {
      const sum = [0, 0, 0];
      const samples = Math.max(1, Math.ceil(step));
      for (let v = 0; v < samples; v++) {
        for (let u = 0; u < samples; u++) {
          const fx = Math.floor(cx * effect.width - size / 2 + (x + u / samples) * step);
          const fy = Math.floor(cy * effect.height - size / 2 + (y + v / samples) * step);
          if (!effect.alpha(fx, fy)) continue;
          const at = (fy * effect.width + fx) * 4;
          for (let c = 0; c < 3; c++) sum[c] += effect.data[at + c];
        }
      }
      const at = (y * ICON + x) * 4;
      out.set(
        x,
        y,
        sum.map((value, c) => out.data[at + c] + (value * 1.35) / samples ** 2),
      );
    }
  }
  return out;
}

/** An arrow that points up twice: jump, and jump again. */
function jumpIcon() {
  const arrow = new Energy(ICON, ICON);
  for (const y of [-6, 3]) {
    arrow.line(
      [
        [-8, y + 6],
        [0, y - 2],
        [8, y + 6],
      ],
      1.9,
      { glow: 2.4, power: y < 0 ? 1.4 : 0.8 },
    );
  }
  return icon(arrow.toPicture('gold'), [0.5, 0.5, ICON], 'gold');
}

function crop(picture, x, y, width, height, background) {
  const out = background ?? new Picture(width, height);
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      if (!picture.alpha(x + u, y + v)) continue;
      const at = ((y + v) * picture.width + x + u) * 4;
      out.set(u, v, picture.data.subarray(at, at + 3), 255, picture.marks[at / 4]);
    }
  }
  return out;
}

/** The top of the head decides, so heads of every height fit. */
function portrait(frame, element) {
  let top = 0;
  for (let y = 0; y < frame.height && !top; y++) {
    for (let x = FOOT_X - 8; x < FOOT_X + 12; x++) if (frame.alpha(x, y)) top = y;
  }
  const y = Math.max(top - 3, FOOT_Y - 60);
  return crop(frame, FOOT_X - 16, y, PORTRAIT, PORTRAIT, plate(PORTRAIT, ELEMENTS[element]));
}

const pictures = [
  ['icon-jump', jumpIcon()],
  ['item-sunpetal-potion', potion('sunpetal', ICON)],
  ['item-moondew-potion', potion('moondew', ICON)],
  ['portrait-warden-mira', portrait(drawClip(mira, mira.clip)[0], 'wind')],
  ...Object.keys(SYMBOLS).map((id) => [`icon-${id}`, symbol(id, ICON)]),
];
for (const classId of Object.keys(HEROES)) {
  const { element, cutIn, icons } = PICTURES[classId];
  const { figure, clips } = await loadHero(classId);
  const effects = VFX[classId]();
  pictures.push([`portrait-${classId}`, portrait(drawClip(figure, clips.idle)[0], element)]);
  const [clip, index, firstRow] = cutIn;
  const pose = drawClip(figure, clips[clip])[index];
  const lift = clips[clip].keys ? pose.bounds().y : 0;
  const { width, height } = CUT_IN;
  pictures.push([
    `cut-in-${classId}`,
    crop(pose, FOOT_X - width / 2, Math.max(0, lift - 2) + firstRow, width, height),
  ]);
  for (const [name, [effectId, frame, ...area]] of Object.entries(icons)) {
    const id = name === 'attack' ? `icon-attack-${classId}` : `icon-${name}`;
    pictures.push([id, icon(effects[effectId][0][frame], area, element)]);
  }
}
saveAtlas({
  id: 'icons',
  source: 'scripts/build-icons.mjs',
  frames: pictures,
  sprites: pictures.map(([id, { width, height }]) => ({
    ...{ id, width, height, frames: [id], frameRate: null },
    ...{ pivot: { x: 0.5, y: 0.5 }, phases: null, hitboxes: {} },
  })),
  width: 512,
  marks: true,
});
