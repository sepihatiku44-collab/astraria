// Portraits, icons, numbers and signs: npm run ui. Portraits and icons are cut out of the other art.
import { clips } from '../assets-source/hero/clips.mjs';
import { drawGear, figureLayers, gear, gearIds } from '../assets-source/hero/layers.mjs';
import { glow, gold } from '../assets-source/hero/materials.mjs';
import { drawPella } from '../assets-source/hero/pella.mjs';
import { drawLayer, FOOT_X, FOOT_Y, stack } from '../assets-source/hero/rig.mjs';
import { Picture } from '../assets-source/render/picture.mjs';
import { Painter, rgb } from '../assets-source/render/paint.mjs';
import { alert, digits, shadow, talk } from '../assets-source/ui/symbols.mjs';
import { saveAtlas } from './save-atlas.mjs';

const PORTRAIT = 34;
const ICON = 30;
const GEAR = 42;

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

const rest = clips.idle.pose(0);
const portrait = (picture, colours) =>
  lay(plate(PORTRAIT, ...colours), picture, FOOT_X - PORTRAIT / 2, FOOT_Y - 65);

/** The Squire in the first clothes. They hide nothing of the face, so the order is simple. */
function squire() {
  const at = ['s', { ...rest, expression: 'smile' }];
  const [cape, tunic] = ['sea-cape', 'squire-tunic'].map((id) => drawGear(id, ...at));
  return stack([
    ...[cape.back, figureLayers.body(...at), tunic.front, cape.front],
    ...[figureLayers['face-calm'](...at), figureLayers['hair-windblown'](...at)],
  ]);
}

/** Gear alone, turned so that it shows best. */
const SHOWN = {
  'sea-cape': ['n', rest],
  'tidewarden-cloak': ['n', rest],
  'sun-buckler': ['w', rest],
  'tide-shield': ['w', rest],
};
const WEAPON = ['s', { ...rest, right: { hand: [-9, 20, 0], aim: Math.PI / 2, rise: 0.8 } }];
const STAFF = ['s', { ...rest, right: { hand: [0, 20, 0], aim: Math.PI / 2, rise: 1.15 } }];
const WEAPONS = { 'harbor-blade': WEAPON, tidebreaker: WEAPON, 'well-staff': STAFF };
function gearIcon(id) {
  const { front, back } = drawLayer(null, gear[id], ...(WEAPONS[id] ?? SHOWN[id] ?? ['s', rest]));
  const picture = stack([back, front]);
  const { x, y, w, h } = picture.bounds();
  const left = Math.round(x + w / 2 - GEAR / 2);
  const top = Math.round(y + h / 2 - GEAR / 2);
  return lay(plate(GEAR, '#231f45', '#5a5590'), picture, left, top);
}

/** The light of an attack: a round shape without the part around (cutX, cutY). */
function lightIcon(colours, cutX, cutY, cut, stars) {
  const painter = new Painter(ICON, ICON, ICON / 2, ICON / 2);
  painter.oval([0, 0], 12.5, 12.5, 0, glow, {
    cut: (u, v) => Math.hypot(u - cutX, v - cutY) < cut,
    light: (u, v) => 0.3 * (u - v) - 0.1,
  });
  for (const [x, y, r] of stars) {
    painter.limb([x - r, y], [x + r, y], 0.7, 0.7, gold, { shadow: false });
    painter.limb([x, y - r], [x, y + r], 0.7, 0.7, gold, { shadow: false });
  }
  return lay(plate(ICON, ...colours), painter.outline(0.4), 0, 0);
}
const skillIcon = lightIcon(['#10243c', '#1c6478'], -0.42, 0.16, 0.92, [
  [-5, 1, 3],
  [-9.5, -7, 1.6],
  [0, 8, 1.6],
]);
/** The big shield before a blue light. */
function guardIcon() {
  const icon = lightIcon(['#101c4c', '#2c5cc0'], 3, 3, 0.1, []);
  const { front, back } = drawLayer(null, gear['tide-shield'], ...SHOWN['tide-shield']);
  const picture = stack([back, front]);
  const { x, y, w, h } = picture.bounds();
  return lay(icon, picture, x + Math.round(w / 2 - ICON / 2), y + Math.round(h / 2 - ICON / 2));
}
function swingIcon() {
  const icon = lightIcon(['#3a2148', '#a8506c'], -0.2, 0.2, 1.06, []);
  const at = ['s', { ...rest, right: { hand: [6, 13, 0], aim: -Math.PI / 2, rise: 0.8 } }];
  const { front } = drawLayer(null, gear['harbor-blade'], ...at);
  const { x, y, w, h } = front.bounds();
  return lay(icon, front, x + Math.round(w / 2 - ICON / 2), y + Math.round(h / 2 - ICON / 2));
}

const pictures = [
  ['portrait-squire', portrait(squire(), ['#1c3f5c', '#5cc8c0'])],
  ['portrait-harbor-guide', portrait(drawPella('s', clips.talk.pose(1)), ['#5c3060', '#f0a08c'])],
  ['icon-crescent-strike', skillIcon],
  ['icon-bulwark', guardIcon()],
  ['icon-sword-swing', swingIcon()],
  ['icon-talk', talk()],
  ['alert', alert()],
  ['shadow', shadow(26, 12)],
  ...digits(),
  ...gearIds.map((id) => [`gear-${id}`, gearIcon(id)]),
];
const sprites = pictures.map(([id, picture]) => ({
  id,
  frames: [picture],
  frameRate: null,
  pivot: [0.5, 0.5],
}));
saveAtlas({ id: 'ui', source: 'assets-source/ui', sprites, width: 256 });
