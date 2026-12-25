// Portraits, icons, numbers and signs: npm run ui. Portraits and icons are cut out of the other art.
import { helpers } from '../assets-source/creatures/helpers.mjs';
import { clips } from '../assets-source/hero/clips.mjs';
import {
  drawBody,
  drawFace,
  drawGear,
  drawHair,
  gear,
  gearIds,
} from '../assets-source/hero/layers.mjs';
import * as mats from '../assets-source/hero/materials.mjs';
import { drawPella } from '../assets-source/hero/pella.mjs';
import { drawLayer, FOOT_X, FOOT_Y, stack } from '../assets-source/hero/rig.mjs';
import { Picture } from '../assets-source/render/picture.mjs';
import { material, Painter, rgb } from '../assets-source/render/paint.mjs';
import { alert, beam, digits, shadow, sign, talk } from '../assets-source/ui/symbols.mjs';
import { buildBladeVfx } from '../assets-source/vfx/blades.mjs';
import { buildCallerVfx } from '../assets-source/vfx/callers.mjs';
import { buildCallingVfx } from '../assets-source/vfx/callings.mjs';
import { buildSageVfx } from '../assets-source/vfx/sages.mjs';
import { saveAtlas } from './save-atlas.mjs';

const { glow, gold } = mats;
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

/** Somebody in their first clothes. ramps: colours for the hair, as in packages/content/src/looks.ts */
function starter({ body, face, hair, hat, cape }) {
  const at = ['s', { ...rest, expression: 'smile' }];
  const worn = (id) => (id ? drawGear(id, ...at) : {});
  const [lock, dye] = hair;
  const locks = drawHair(lock, Boolean(hat), ...at);
  return stack([
    ...[worn(cape).back, tint(locks.back, dye), drawBody(...at), worn(body).front],
    ...[worn(cape).front, drawFace(face, ...at), tint(locks.front, dye), worn(hat).front],
  ]);
}
const HONEY = ['4e2722', '7e4530', 'b8733e', 'e3a354', 'f9d081', 'ffefb8'].map((c) => rgb(`#${c}`));
/** The hair is drawn in one colour. The game dyes it in the same way. */
function tint(picture, dye) {
  if (!picture || !dye) return picture;
  const ramp = dye.split(' ').map((c) => rgb(`#${c}`));
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const n = HONEY.findIndex((c) => c.every((value, k) => value === data[i + k]));
    if (n >= 0) data.set(ramp[n], i);
  }
  return picture;
}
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
  'swallow-tails': ['n', rest],
  'banner-cloak': ['n', rest],
  'dawn-mirror': ['w', rest],
  'ember-ward': ['w', rest],
  'moon-disc': ['w', rest],
  'feather-quiver': ['n', rest],
};
const WEAPON = ['s', { ...rest, right: { hand: [-9, 20, 0], aim: Math.PI / 2, rise: 0.8 } }];
const STAFF = ['s', { ...rest, right: { hand: [0, 20, 0], aim: Math.PI / 2, rise: 1.15 } }];
const LEFT = ['s', { ...rest, left: { hand: [9, 20, 0], aim: -Math.PI / 2, rise: 0.8 } }];
const WEAPONS = {
  ...{ 'harbor-blade': WEAPON, tidebreaker: WEAPON, dawnquill: WEAPON, emberfang: WEAPON },
  ...{ 'well-staff': STAFF, moonsickle: STAFF, 'lily-staff': STAFF },
  ...{ 'orrery-staff': STAFF, 'lantern-crozier': STAFF, 'dipper-staff': STAFF },
  'acorn-sling': WEAPON,
  'spark-rod': ['s', { ...rest, right: { hand: [-4, 20, 0], aim: Math.PI / 2, rise: 0.9 } }],
  ...{ 'reed-saber': WEAPON, oathcleaver: STAFF, 'right-fang': WEAPON, 'whisper-dirk': WEAPON },
  ...{ 'left-fang': LEFT, 'echo-dirk': LEFT },
  'willow-bow': ['e', { ...rest, right: { hand: [0, 24, 6], aim: 0, rise: 1.57 } }],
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
function dashIcon(colours = ['#143c34', '#2c9470']) {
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
  return lay(plate(ICON, ...colours), painter.outline(0.4), 0, 0);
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

/** What found gear lies in: the better it is, the finer the chest. */
function chest(box, metal, gem) {
  return item((p) => {
    const wall = (x1, x2, y1, y2) => [
      [x1, y1],
      [x2, y1],
      [x2, y2],
      [x1, y2],
    ];
    p.shape(wall(-9, 9, -1, 8), box, {
      bevel: 2,
      light: (x, y) => (y > 3.4 && y < 4.4 ? -0.2 : 0),
    });
    p.shape(
      [
        [-9.6, -1],
        [-9, -5],
        [-6, -8],
        [6, -8],
        [9, -5],
        [9.6, -1],
      ],
      box,
      { bevel: 4 },
    );
    for (const x of [-6.6, 6.6]) p.limb([x, -6.8], [x, 7.4], 1.1, 1.1, metal, { shadow: false });
    p.limb([-9, -0.6], [9, -0.6], 1, 1, metal);
    p.oval([0, 0.4], 3.2, 3.4, 0, metal);
    p.oval([0, 0.4], 1.9, 2.1, 0, gem, { shadow: false, light: (u, v) => -0.2 * (u + v) });
  });
}
const chests = {
  common: chest(mats.wood, mats.steel, mats.linen),
  uncommon: chest(mats.fern, mats.steel, mats.mint),
  rare: chest(mats.cosmos, mats.silver, mats.sky),
  epic: chest(mats.violet, gold, mats.moonlight),
  legendary: chest(mats.scarlet, gold, mats.amber),
};

/** A picture of an effect on a plate, a part of it or all of it. */
function effectIcon(colours, [sprite, frame], { shrink = 1, dx = 0, dy = 0 } = {}, more = []) {
  const icon = plate(ICON, ...colours);
  for (const [picture, x, y, s] of [[effects[sprite][0][frame], dx, dy, shrink], ...more]) {
    const { x: bx, y: by, w, h } = picture.bounds();
    const middle = (from, size, off) => Math.round(from + size / 2 - (ICON * s) / 2 - off * s);
    lay(icon, picture, middle(bx, w, x), middle(by, h, y), s);
  }
  return icon;
}
/** Somebody who can be called, a part of them or all of them. */
function creatureIcon(id, colours, { direction = 's', shrink = 1, more = [[0, 0]] }) {
  const icon = plate(ICON, ...colours);
  const { clips: own } = helpers.find((helper) => helper.id === id);
  const picture = own.idle.draw(direction, 0);
  const { x, y, w, h } = picture.bounds();
  const middle = (from, size, off) => Math.round(from + size / 2 - (ICON * shrink) / 2 - off);
  for (const [dx, dy] of more) lay(icon, picture, middle(x, w, dx), middle(y, h, dy), shrink);
  return icon;
}
const effects = {
  ...buildCallingVfx(),
  ...buildBladeVfx(),
  ...buildSageVfx(),
  ...buildCallerVfx(),
};
const [of, ROSE, LEAF, SUN] = [
  (id, frame) => effects[id][0][frame],
  ['#4c1838', '#b8506c'],
  ['#0f3828', '#2c8458'],
  ['#5c2c14', '#d8862c'],
];
const [NIGHT, FIRE, ICE, STORM] = [
  ['#241248', '#6440a8'],
  ['#3c0c18', '#a83020'],
  ['#0c2450', '#2c78b0'],
  ['#0c1848', '#2c50b0'],
];
const [SKY, EARTH, DUSK] = [
  ['#0c2860', '#3c78c8'],
  ['#341808', '#94582c'],
  ['#1c1240', '#5c4890'],
];
const [JADE, STARRY, PEARL] = [
  ['#0c3028', '#2c8464'],
  ['#0c1048', '#3c50b0'],
  ['#3c2450', '#a878b0'],
];
const callingIcons = {
  // Acolyte
  glimmer: effectIcon(ROSE, ['shot-glimmer-14', 0]),
  'petal-drift': effectIcon(ROSE, ['heal-light', 2], { shrink: 2 }),
  'lumen-bolt': effectIcon(ROSE, ['shot-lumen-bolt-14', 0], { shrink: 2 }),
  'mending-bloom': effectIcon(['#143c34', '#3c9450'], ['bloom-lotus', 6], { shrink: 5 }),
  'thorn-garden': effectIcon(LEAF, ['thorn-roses', 5], { shrink: 3 }),
  'sanctuary-pulse': effectIcon(SUN, ['sanctuary-ground', 0], { shrink: 6 }),
  dawnfall: effectIcon(SUN, ['dawn-pillar', 3], { shrink: 6 }),
  // Scout
  'quick-shot': effectIcon(LEAF, ['shot-quick-shot-14', 0]),
  quickstep: dashIcon(['#3c3410', '#a89030']),
  'piercing-shot': effectIcon(['#0c2c44', '#1c8c94'], ['shot-piercing-shot-14', 0], { shrink: 2 }),
  'feather-fan': effectIcon(SUN, ['shot-feather-fan-12', 0], {}, [
    [of('shot-feather-fan-14', 0), 5, 2, 1],
    [of('shot-feather-fan-10', 0), -5, 2, 1],
  ]),
  'snare-trap': effectIcon(LEAF, ['hold-vines', 0], { shrink: 1 }),
  'falcon-eye': effectIcon(['#0c2c44', '#1c8c94'], ['falcon-up', 2], { shrink: 5 }),
  'falcon-rain': effectIcon(STORM, ['falcon-dive', 1], { shrink: 5 }),
  // Apprentice
  'star-dart': effectIcon(NIGHT, ['shot-star-dart-14', 0]),
  'blink-step': effectIcon(NIGHT, ['star-ring', 4], { shrink: 7 }),
  'ember-orb': effectIcon(FIRE, ['shot-ember-orb-14', 0], { shrink: 2 }),
  'arc-lightning': effectIcon(STORM, ['arc-impact', 2], { shrink: 3 }),
  'frost-ring': effectIcon(ICE, ['frost-crystals-0', 4], { shrink: 2 }),
  'star-veil': effectIcon(NIGHT, ['aura-star-veil-front', 0], { shrink: 3 }),
  'falling-star': effectIcon(FIRE, ['star-fall', 0], { shrink: 5 }),
  // Swiftblade
  'reed-cut': effectIcon(SKY, ['reed-cut-e', 1], { shrink: 3 }),
  'swallow-step': dashIcon(['#0c2850', '#3c88c8']),
  'skimming-cut': effectIcon(SKY, ['swallow-bird-ne', 0], { shrink: 2 }),
  'three-swallows': effectIcon(SKY, ['swallow-a-e', 1], { shrink: 5, dx: -4 }, [
    [of('swallow-a-e', 1), 0, 0, 5],
    [of('swallow-a-e', 1), 4, 0, 5],
  ]),
  crosswind: effectIcon(['#0c2c44', '#1c8c94'], ['shot-crosswind-14', 0], { shrink: 3 }),
  'still-water': effectIcon(SKY, ['aura-still-water-ground', 0], { shrink: 3 }),
  'hundred-wings': effectIcon(NIGHT, ['wing-cut-0', 1], { shrink: 5 }, [
    [of('wing-cut-1', 1), 0, 0, 5],
    [of('wing-cut-2', 1), 0, 0, 5],
    [of('wing-cut-3', 1), 0, 0, 5],
  ]),
  // Banneret
  'broad-swing': effectIcon(SUN, ['broad-swing-e', 1], { shrink: 5 }),
  'shoulder-rush': dashIcon(['#4c2410', '#c07828']),
  'oath-cleave': effectIcon(EARTH, ['shot-oath-cleave-0', 0], { shrink: 3 }),
  millwheel: effectIcon(EARTH, ['millwheel', 1], { shrink: 6 }),
  'falling-gate': effectIcon(FIRE, ['gate-burst', 3], { shrink: 5 }),
  unbowed: shieldIcon('ember-ward', ['#4c2410', '#d08430'], []),
  'last-verdict': effectIcon(STORM, ['verdict-sword', 4], { shrink: 7 }),
  // Twinfang
  'twin-bite': effectIcon(FIRE, ['fang-a-e', 1], { shrink: 3, dx: 3 }, [
    [of('fang-b-w', 1), -4, 0, 3],
  ]),
  pounce: dashIcon(['#4c1018', '#d0502c']),
  'fang-flurry': effectIcon(FIRE, ['fang-a-e', 1], { shrink: 3, dx: -6 }, [
    [of('fang-b-e', 1), 0, 0, 3],
    [of('fang-a-e', 1), 6, 0, 3],
  ]),
  'cross-rend': effectIcon(ROSE, ['cross-rend', 1], { shrink: 5 }),
  'whirling-fangs': effectIcon(EARTH, ['shot-whirling-fangs', 0], { shrink: 2 }),
  'wild-tempo': effectIcon(FIRE, ['ember-flames', 2], { shrink: 2 }),
  'dance-of-embers': effectIcon(NIGHT, ['ember-wheel', 1], { shrink: 5 }),
  // Duskblade
  'quiet-cut': effectIcon(DUSK, ['quiet-cut-e', 1], { shrink: 3 }),
  'smoke-step': dashIcon(['#1c1038', '#6c4ca8']),
  'thrown-thorns': effectIcon(DUSK, ['shot-thrown-thorns-14', 0], {}, [
    [of('shot-thrown-thorns-14', 0), -6, -6, 1],
    [of('shot-thrown-thorns-14', 0), 6, 6, 1],
  ]),
  'behind-you': effectIcon(ROSE, ['last-cut-e', 1], { shrink: 7 }),
  'dusk-mist': effectIcon(DUSK, ['mist-field', 0], { shrink: 7 }),
  'veil-of-dusk': effectIcon(DUSK, ['smoke-puff', 3], { shrink: 4 }),
  'last-light': effectIcon(DUSK, ['dusk-moon', 4], { shrink: 4 }),
  // Stillfist
  'open-palm': effectIcon(JADE, ['jade-palm', 1], { shrink: 4 }),
  'reed-bend': dashIcon(['#0c3828', '#3c9c78']),
  stonebreaker: effectIcon(EARTH, ['jade-spark', 2], { shrink: 2 }),
  'willow-kicks': effectIcon(JADE, ['willow-wheel', 1], { shrink: 5 }),
  'still-breath': effectIcon(JADE, ['aura-still-breath-front', 4], { shrink: 3 }, [
    [of('aura-still-breath-back', 4), 0, 0, 3],
  ]),
  'temple-bell': effectIcon(SUN, ['temple-bell', 3], { shrink: 5 }),
  'thousand-palms': effectIcon(NIGHT, ['jade-palm', 1], { shrink: 5 }, [
    [of('jade-palm', 1), -8, 3, 7],
    [of('jade-palm', 1), 8, 3, 7],
  ]),
  // Starsage
  'star-seed': effectIcon(STARRY, ['shot-star-seed-14', 0], { shrink: 2 }),
  'folded-sky': effectIcon(STARRY, ['astral-ring', 4], { shrink: 6 }),
  'three-comets': effectIcon(STARRY, ['shot-three-comets-14', 0], { shrink: 3, dx: -5, dy: 4 }, [
    [of('shot-three-comets-14', 1), 6, -4, 3],
  ]),
  'deep-well': effectIcon(DUSK, ['well-field', 0], { shrink: 6 }),
  thunderhead: effectIcon(STORM, ['storm-bolt-1', 1], { shrink: 5 }, [
    [of('storm-cloud', 2), 0, -8, 8],
  ]),
  'star-chart': effectIcon(STARRY, ['aura-star-chart-ground', 0], { shrink: 3 }),
  'nine-stars': effectIcon(ROSE, ['night-star', 0], { shrink: 4 }),
  // Dawnkeeper
  'wick-light': effectIcon(PEARL, ['shot-wick-light-14', 0], { shrink: 1 }),
  'lantern-glide': dashIcon(['#4c2c54', '#b888b8']),
  'halo-toss': effectIcon(SUN, ['shot-halo-toss', 0], { shrink: 2 }),
  'feather-ward': effectIcon(SKY, ['wings-close', 1], { shrink: 6 }),
  'morning-hymn': effectIcon(SUN, ['song-note', 0], { shrink: 1 }),
  'telling-light': effectIcon(PEARL, ['telling-field', 0], { shrink: 5 }),
  'second-morning': effectIcon(ROSE, ['sunrise', 5], { shrink: 7 }),
  // Wellcaller. Who can be called is on the icon
  'ladle-toss': effectIcon(ICE, ['shot-ladle-toss-14', 0], { shrink: 2 }),
  'slip-under': dashIcon(['#0c2c54', '#3c9cc0']),
  'call-droplings': creatureIcon('dropling', ICE, {
    more: [
      [-8, 5],
      [7, -1],
    ],
  }),
  'call-drum-toad': creatureIcon('drum-toad', LEAF, { shrink: 1.35 }),
  moonwell: effectIcon(NIGHT, ['moonwell-field', 0], { shrink: 5 }),
  overflow: effectIcon(STORM, ['brook-geyser', 5], { shrink: 5 }),
  'call-tidewhale': creatureIcon('tidewhale', DUSK, { direction: 'se', shrink: 2.7 }),
  // Beastfriend
  'acorn-shot': effectIcon(LEAF, ['shot-acorn-shot', 2], { shrink: 1 }),
  'hare-hop': dashIcon(['#28480c', '#90b83c']),
  fetch: effectIcon(EARTH, ['paw-mark', 3], { shrink: 2.4 }),
  'hedgehog-roll': effectIcon(LEAF, ['shot-hedgehog-roll', 0], { shrink: 1.5 }),
  'honey-treat': effectIcon(SUN, ['honey-comb', 6], { shrink: 4 }),
  'kites-above': effectIcon(SKY, ['kite-dive', 1], { shrink: 5 }),
  'wild-heart': creatureIcon('elder-bramble', FIRE, { direction: 'se', shrink: 2.9 }),
};

const pictures = [
  ['portrait-squire', portrait(squire(), ['#1c3f5c', '#5cc8c0'])],
  [
    'portrait-acolyte',
    portrait(
      starter({
        ...{ body: 'lily-habit', face: 'face-gentle' },
        hair: ['flowing', '5e2348 903a68 c65c88 ea88aa fbb6cc ffe4ec'],
      }),
      ['#6c2c4c', '#f0a0b4'],
    ),
  ],
  [
    'portrait-scout',
    portrait(
      starter({
        ...{ body: 'fern-jerkin', face: 'face-lively' },
        hair: ['ponytail', '2e1618 4c2622 733c2c 9c5c3c c48758 eabb8a'],
      }),
      ['#1c4c34', '#8cd078'],
    ),
  ],
  [
    'portrait-apprentice',
    portrait(
      starter({
        ...{ body: 'dusk-coat', face: 'face-bold', hat: 'stargazer-hat' },
        hair: ['bob', '382858 563f86 7a60b2 a088d6 c6b4f0 ebe2ff'],
      }),
      ['#2c1c5c', '#9c80e0'],
    ),
  ],
  [
    'portrait-swiftblade',
    portrait(
      starter({
        ...{ body: 'swallow-coat', face: 'face-calm', cape: 'swallow-tails' },
        hair: ['ponytail', '1c3460 2c5490 427cba 66a8dc 9cd2f4 daf2ff'],
      }),
      ['#14305c', '#8cc8f0'],
    ),
  ],
  [
    'portrait-banneret',
    portrait(
      starter({
        ...{ body: 'banner-plate', face: 'face-bold', cape: 'banner-cloak' },
        hair: ['spiky', '581c24 8c2f30 c04e3e e67a56 fba884 ffd8c0'],
      }),
      ['#5c3010', '#f0c060'],
    ),
  ],
  [
    'portrait-twinfang',
    portrait(
      starter({
        ...{ body: 'ember-vest', face: 'face-lively', hat: 'fang-band' },
        hair: ['twin-tails', '581c24 8c2f30 c04e3e e67a56 fba884 ffd8c0'],
      }),
      ['#4c1428', '#e87850'],
    ),
  ],
  [
    'portrait-duskblade',
    portrait(
      starter({
        ...{ body: 'evening-garb', face: 'face-gentle', hat: 'evening-cowl' },
        hair: ['bob', '14121f 23223a 353855 4e5678 7683a6 b4c0dc'],
      }),
      ['#1c1038', '#9878d0'],
    ),
  ],
  [
    'portrait-stillfist',
    portrait(
      starter({
        ...{ body: 'temple-gi', face: 'face-calm', cape: 'bead-string' },
        hair: ['spiky', '2e1618 4c2622 733c2c 9c5c3c c48758 eabb8a'],
      }),
      ['#0c4030', '#6cc8a0'],
    ),
  ],
  [
    'portrait-starsage',
    portrait(
      starter({
        ...{ body: 'comet-robe', face: 'face-gentle', hat: 'comet-circlet' },
        hair: ['flowing', '4a4a62 6c7088 9298b0 b9c1d2 dde4ee ffffff'],
      }),
      ['#101450', '#6c84e0'],
    ),
  ],
  [
    'portrait-dawnkeeper',
    portrait(
      starter({ ...{ body: 'vigil-robe', face: 'face-gentle', hat: 'vigil-veil' }, hair: ['bob'] }),
      ['#5c3868', '#e8b8d0'],
    ),
  ],
  [
    'portrait-wellcaller',
    portrait(
      starter({
        ...{ body: 'wellwater-robe', face: 'face-calm', hat: 'ripple-hat' },
        hair: ['twin-tails', '14443e 206a58 389478 62bc98 9ae0bc d8fae4'],
      }),
      ['#0c3c5c', '#70d0d8'],
    ),
  ],
  [
    'portrait-beastfriend',
    portrait(
      starter({
        ...{ body: 'thicket-coat', face: 'face-lively', hat: 'fox-hood' },
        hair: ['windblown', '2e1618 4c2622 733c2c 9c5c3c c48758 eabb8a'],
      }),
      ['#24481c', '#b8cc60'],
    ),
  ],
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
  ...Object.entries(callingIcons).map(([id, picture]) => [`icon-${id}`, picture]),
  ['icon-talk', talk()],
  ['quest-new', sign('new')],
  ['quest-ready', sign('ready')],
  ...Object.entries(items).map(([id, picture]) => [`item-${id}`, picture]),
  ...Object.entries(chests).map(([id, picture]) => [`chest-${id}`, picture]),
  // Common things have no light
  ['beam-uncommon', beam(14, 44, ['#3cc860', '#90f490', '#f0ffe0'])],
  ['beam-rare', beam(18, 66, ['#2c80f0', '#74c4ff', '#f0fcff'])],
  ['beam-epic', beam(22, 88, ['#9038e8', '#d08cff', '#fff0ff'])],
  ['beam-legendary', beam(28, 116, ['#f07c18', '#ffc040', '#fffce0'])],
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
