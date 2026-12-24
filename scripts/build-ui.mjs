// Portraits, icons, numbers and signs: npm run ui. Portraits and icons are cut out of the other art.
import { clips } from '../assets-source/hero/clips.mjs';
import {
  drawBody,
  drawFace,
  drawGear,
  drawHair,
  gear,
  gearIds,
} from '../assets-source/hero/layers.mjs';
import { glow, gold } from '../assets-source/hero/materials.mjs';
import { drawPella } from '../assets-source/hero/pella.mjs';
import { drawLayer, FOOT_X, FOOT_Y, stack } from '../assets-source/hero/rig.mjs';
import { Picture } from '../assets-source/render/picture.mjs';
import { material, Painter, rgb } from '../assets-source/render/paint.mjs';
import { alert, digits, shadow, sign, talk } from '../assets-source/ui/symbols.mjs';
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
    ...[cape.back, drawBody(...at), tunic.front, cape.front],
    ...[drawFace('face-calm', ...at), drawHair('windblown', false, ...at).front],
  ]);
}

/** Gear alone, turned so that it shows best. */
const SHOWN = {
  'sea-cape': ['n', rest],
  'tidewarden-cloak': ['n', rest],
  'sun-buckler': ['w', rest],
  'tide-shield': ['w', rest],
  'dawn-mantle': ['n', rest],
  'ember-cloak': ['n', rest],
  'moon-shawl': ['n', rest],
  'dawn-mirror': ['w', rest],
  'ember-ward': ['w', rest],
  'moon-disc': ['w', rest],
};
const WEAPON = ['s', { ...rest, right: { hand: [-9, 20, 0], aim: Math.PI / 2, rise: 0.8 } }];
const STAFF = ['s', { ...rest, right: { hand: [0, 20, 0], aim: Math.PI / 2, rise: 1.15 } }];
const WEAPONS = {
  ...{ 'harbor-blade': WEAPON, tidebreaker: WEAPON, dawnquill: WEAPON, emberfang: WEAPON },
  ...{ 'well-staff': STAFF, moonsickle: STAFF },
};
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
/** A shield before a light. */
function shieldIcon(id, colours, stars) {
  const icon = lightIcon(colours, 3, 3, 0.1, stars);
  const { front, back } = drawLayer(null, gear[id], ...SHOWN[id]);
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

/** Rays around a small sun, and the blade that catches them. */
function rallyIcon() {
  const painter = new Painter(ICON, ICON, ICON / 2, ICON / 2);
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    const at = (far) => [Math.cos(a) * far, Math.sin(a) * far];
    painter.strand([at(5), at(n % 2 ? 10 : 13.5)], [1.7, 0.4], gold, { shadow: false });
  }
  const icon = lay(plate(ICON, '#5c2c14', '#d8862c'), painter.outline(0.4), 0, 0);
  const at = ['s', { ...rest, right: { hand: [0, 13, 0], aim: 0, rise: 1.57 } }];
  const { front } = drawLayer(null, gear['harbor-blade'], ...at);
  const { x, y, w, h } = front.bounds();
  return lay(icon, front, x + Math.round(w / 2 - ICON / 2), y + Math.round(h / 2 - ICON / 2));
}
/** A star of light with a ring that runs away from it. */
function novaIcon() {
  const painter = new Painter(ICON, ICON, ICON / 2, ICON / 2);
  painter.oval([0, 2], 13, 9, 0, glow, { cut: (u, v) => Math.hypot(u, v) < 0.78 });
  for (const [x, y, wide] of [
    [0, -13, 3],
    [0, 12, 3],
    [-9, 0, 2.4],
    [9, 0, 2.4],
    [-6, -7, 1.6],
    [6, -7, 1.6],
  ])
    painter.strand(
      [
        [0, 0],
        [x, y],
      ],
      [wide, 0.4],
      gold,
      { shadow: false },
    );
  painter.oval([0, 0], 3.4, 3.4, 0, glow, { shadow: false });
  return lay(plate(ICON, '#0c2c44', '#1c8c94'), painter.outline(0.4), 0, 0);
}
/** Three gusts, the longest in the middle. */
function dashIcon() {
  const painter = new Painter(ICON, ICON, ICON / 2, ICON / 2);
  for (const [y, from, to] of [
    [-7, -8, 7],
    [0, -12, 11],
    [7, -5, 8],
  ]) {
    painter.strand(
      [
        [from, y],
        [to - 5, y],
      ],
      [0.5, 2],
      glow,
      { shadow: false },
    );
    painter.strand(
      [
        [to - 5, y - 4],
        [to, y],
        [to - 5, y + 4],
      ],
      [0.8, 1.9, 0.8],
      glow,
      {
        shadow: false,
      },
    );
  }
  return lay(plate(ICON, '#143c34', '#2c9470'), painter.outline(0.4), 0, 0);
}

/** Things for the bag. They also lie on the ground, so they have no plate. */
const ITEM = 20;
const item = (draw) => {
  const painter = new Painter(ITEM, ITEM, ITEM / 2, ITEM / 2);
  draw(painter);
  return painter.outline(0.4);
};
const dew = material('1c4a8c 2470b4 38a0d8 66ccf0 a4ecfc e4fdff', { shine: 0.8, ambient: 0.35 });
const green = material('17503a 2c7a40 50a448 86cc58 c4ec84', { ambient: 0.4 });
const cup = material('8c5a68 c88c8c f0c8b4 fff0dc ffffff', { ambient: 0.5 });
const items = {
  coin: item((p) => {
    p.oval([0, 0], 6.4, 7, 0, gold);
    p.oval([0, 0], 4, 4.6, 0, gold, { light: () => -0.16 });
    p.limb([0, -2], [0, 2], 0.9, 0.9, gold, { light: () => 0.4, shadow: false });
  }),
  'clover-tea': item((p) => {
    p.oval([6.4, 2], 3, 3, 0, cup, { cut: (u, v) => Math.hypot(u, v) < 0.5 });
    p.shape(
      [
        [-7, -2],
        [6, -2],
        [4, 7],
        [-5, 7],
      ],
      cup,
      { bevel: 3 },
    );
    p.oval([-0.5, -2.4], 6.8, 2.6, 0, cup);
    p.oval([-0.5, -2.4], 5, 1.7, 0, green);
    for (const [x, y] of [
      [-2, -6.6],
      [2, -6.6],
      [0, -4],
    ])
      p.oval([x, y], 1.9, 1.7, 0, green);
  }),
  'puff-dew': item((p) => {
    p.oval([0, 2], 6, 5.6, 0, dew, { light: (u, v) => 0.14 * v });
    p.limb([0, -1], [0.6, -7], 3.6, 0.6, dew);
  }),
  'boar-moss': item((p) => {
    for (const [x, y, r] of [
      [-4, 2, 4.4],
      [4, 2, 4.4],
      [0, -1.4, 5],
    ])
      p.oval([x, y], r, r * 0.86, 0, green, {
        light: (u, v) => Math.sin(u * 9 + x) * Math.cos(v * 8) * 0.16,
      });
    p.oval([1, -4], 2, 1.7, 0, cup);
    p.oval([1, -4], 0.8, 0.7, 0, gold, { shadow: false });
  }),
};

const pictures = [
  ['portrait-squire', portrait(squire(), ['#1c3f5c', '#5cc8c0'])],
  ['portrait-harbor-guide', portrait(drawPella('s', clips.talk.pose(1)), ['#5c3060', '#f0a08c'])],
  ['icon-crescent-strike', skillIcon],
  [
    'icon-shield-bash',
    shieldIcon(
      'sun-buckler',
      ['#4c2410', '#d08430'],
      [
        [9, -8, 3],
        [-10, 6, 2],
      ],
    ),
  ],
  ['icon-bulwark', shieldIcon('tide-shield', ['#101c4c', '#2c5cc0'], [])],
  ['icon-dawn-rally', rallyIcon()],
  ['icon-lumen-nova', novaIcon()],
  ['icon-gale-step', dashIcon()],
  ['icon-sword-swing', swingIcon()],
  ['icon-talk', talk()],
  ['quest-new', sign('new')],
  ['quest-ready', sign('ready')],
  ...Object.entries(items).map(([id, picture]) => [`item-${id}`, picture]),
  // The aura of the tea has the same sign as the tea
  ['icon-clover-tea', lay(plate(ICON, '#143c34', '#3c9450'), items['clover-tea'], -5, -5)],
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
