// Which effects the game has. id: [frames, frames per second, [pivot x, y]]
import { clamp, Energy, lerp, noise, smooth } from '../render/energy.mjs';
import { crackle, explosion, glow, impact, pillar, rays, slash } from './effects.mjs';
import {
  crown,
  fins,
  flare,
  halo,
  mist,
  plates,
  sunburst,
  tide,
  wards,
  wings,
  wisps,
  wyrm,
} from './auras.mjs';
import { cracks, motes } from './things.mjs';

const DIRECTIONS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
export const MIDDLE = [0.5, 0.5];
/** How flat circles on the ground look. */
const SQUASH = 0.74;
export const eight = (name, rate, draw) =>
  Object.fromEntries(DIRECTIONS.map((id, i) => [`${name}-${id}`, [draw(i * 45), rate, MIDDLE]]));

/** The light that leaves the blade and runs outwards over the ground. angle: the way it flies. */
export const wave = (element, angle, { reach = 104, size = 236, count = 8 } = {}) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const radius = lerp(40, reach, 1 - (1 - t) ** 1.8);
    const fade = 1 - smooth(0.4, 1, t) * 0.85;
    const half = lerp(74, 84, t);
    return new Energy(size, size)
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v);
        if (far > radius + 5 || far < radius - 44) return 0;
        const off = Math.abs(
          (((((Math.atan2(v, x) * 180) / Math.PI - angle) % 360) + 540) % 360) - 180,
        );
        if (off > half) return 0;
        const edge = Math.cos(((off / half) * Math.PI) / 2) ** 0.6;
        const depth = (radius - far) / (30 * edge + 0.5);
        if (depth < -0.16 || depth > 1.4) return 0;
        const front = Math.exp(-((depth / 0.13) ** 2)) * 1.7;
        const streak = noise(off * 0.22 + (Math.sign(v) + 2) * 9, far * 0.045 - t * 3, 2);
        const tail = clamp(1 - depth / 1.4) ** 1.6 * (0.1 + 1.1 * streak ** 1.6);
        return (front + tail) * edge * fade;
      })
      .toPicture(element);
  });

/** A quick ring on the ground. */
export const ring = (element, { width = 120, count = 7 } = {}) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const reach = lerp(10, width / 2 - 6, 1 - (1 - t) ** 2);
    return new Energy(width, Math.round(width * SQUASH))
      .add((x, y) => {
        const far = Math.hypot(x, y / SQUASH);
        return Math.exp(-(((far - reach) / lerp(5, 2.4, t)) ** 2)) * 1.3 * (1 - t * 0.8);
      })
      .toPicture(element);
  });

/** Lines of light on the ground that are drawn while the blade gathers strength. */
export const sigil = (element, { radius = 44, count = 8 } = {}) => {
  const [width, height] = [radius * 2 + 16, Math.round((radius * 2 + 16) * SQUASH)];
  const TAU = Math.PI * 2;
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const energy = new Energy(width, height);
    const drawn = clamp(t * 1.5) * TAU;
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v);
      const around = (Math.atan2(v, x) + TAU * 1.25) % TAU;
      const line = (r, w) => clamp(1.3 - Math.abs(far - r) / w);
      const rings = Math.max(line(radius, 1.6), line(radius * 0.78, 1));
      const ticks =
        far > radius * 0.8 && far < radius * 0.97 && Math.abs(((around * 24) / TAU) % 1) < 0.3
          ? 0.8
          : 0;
      return (around < drawn ? Math.max(rings, ticks) : 0) + 0.16 * clamp(1 - far / radius);
    });
    // A sun with eight rays in the middle
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * TAU + t * 0.7;
      const [from, to] = [radius * 0.26, radius * (n % 2 ? 0.5 : 0.72) * clamp(t * 1.8)];
      if (to > from)
        energy.line(
          [
            [Math.cos(a) * from, Math.sin(a) * from * SQUASH],
            [Math.cos(a) * to, Math.sin(a) * to * SQUASH],
          ],
          0.9,
          { glow: 1.6, power: 0.9, taper: true },
        );
    }
    return energy.toPicture(element, { dither: 0.6 });
  });
};

/** Lines of wind behind someone who dashes. angle: the way they go. */
const streak = (element, angle, { size = 132, count = 6 } = {}) => {
  const way = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(way), Math.sin(way)];
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const energy = new Energy(size, size);
    for (let n = 0; n < 7; n++) {
      const side = (n - 3) * 5.4;
      const from = -8 - ((n * 7) % 13) + t * 16;
      const long = (28 + ((n * 11) % 17)) * (1 - t * 0.75);
      const at = (back) => [
        cos * (from - back) - sin * side,
        (sin * (from - back) + cos * side * 0.8) * 0.86,
      ];
      energy.line([at(0), at(long * 0.5), at(long)], n % 3 === 0 ? 2 : 1.2, {
        ...{ glow: 2.2, power: 1.1 * (1 - t * 0.7), taper: true },
      });
    }
    return energy.toPicture(element);
  });
};

/** Three stars that circle above the head of someone who is stunned. */
const stars = (element, { width = 44, height = 22, count = 12 } = {}) =>
  Array.from({ length: count }, (_, i) => {
    const energy = new Energy(width, height);
    for (let n = 0; n < 3; n++) {
      const a = ((n + i / count) / 3) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * 15, Math.sin(a) * 4.5];
      const size = 3 + Math.sin(a) * 1.2;
      for (const [dx, dy] of [
        [size, 0],
        [0, size],
      ])
        energy.line(
          [
            [x - dx, y - dy],
            [x + dx, y + dy],
          ],
          1.1,
          { glow: 0.9, power: 1.1 },
        );
    }
    return energy.toPicture(element, { dither: 0.2 });
  });

const mote = (element, kind) => [motes(element, kind), 10, MIDDLE];

export const buildVfx = () => ({
  ...eight('swing', 24, (a) =>
    slash('lumen', {
      from: a + 82,
      to: a - 82,
      radius: 46,
      thick: 20,
      squeeze: SQUASH,
      count: 5,
      size: 108,
    }),
  ),
  ...eight('crescent', 24, (a) =>
    slash('lumen', {
      from: a + 112,
      to: a - 104,
      radius: 82,
      thick: 48,
      squeeze: SQUASH,
      count: 7,
      size: 180,
    }),
  ),
  ...eight('crescent-gold', 24, (a) =>
    slash('gold', {
      from: a + 100,
      to: a - 96,
      radius: 60,
      thick: 26,
      squeeze: SQUASH,
      count: 7,
      size: 136,
      seed: 9,
    }),
  ),
  ...eight('crescent-wave', 20, (a) => wave('lumen', a)),
  'lumen-sigil': [sigil('lumen'), 26, MIDDLE],
  'lumen-ring': [ring('lumen'), 22, MIDDLE],
  'dust-ring': [ring('frost', { width: 76, count: 6 }), 20, MIDDLE],
  'lumen-glow': [glow('lumen', { size: 96 }), null, MIDDLE],
  'lamp-glow': [glow('gold', { size: 72 }), null, MIDDLE],
  'lumen-crackle': [crackle('lumen', 3, { size: 64, count: 5 }), 18, MIDDLE],
  'lumen-cracks': [cracks('lumen', { width: 120, height: 60, count: 8 }), 9, [0.5, 0.42]],
  'hit-spark': [impact('gold', { size: 60, count: 5 }), 24, MIDDLE],
  'hit-burst': [impact('lumen', { size: 104, count: 6, seed: 5, rays: 12 }), 22, MIDDLE],
  'hit-pillar': [pillar('lumen', { width: 78, height: 120, count: 9 }), 20, [0.5, 98 / 120]],
  'hurt-burst': [impact('petal', { size: 70, count: 5, seed: 3 }), 22, MIDDLE],
  'puff-splash': [explosion('frost', { size: 104, count: 9 }), 20, [0.5, 0.62]],
  'aura-tidewarden-ground': [tide('frost'), 10, MIDDLE],
  'aura-tidewarden-back': [crown('frost', 'back'), 12, [0.5, 78 / 96]],
  'aura-tidewarden-front': [crown('frost', 'front'), 12, [0.5, 78 / 96]],
  'aura-tidewarden-wings': [fins('frost'), 9, [0.5, 84 / 104]],
  'aura-dawnfeather-ground': [sunburst('gold'), 9, MIDDLE],
  'aura-dawnfeather-back': [mist('dawn', 'back', { seed: 4 }), 9, [0.5, 84 / 104]],
  'aura-dawnfeather-front': [crown('gold', 'front', { tongues: 10 }), 10, [0.5, 78 / 96]],
  'aura-dawnfeather-wings': [wings('dawn'), 9, [0.5, 84 / 104]],
  'aura-emberwyrm-ground': [tide('fire', { radius: 44 }), 10, MIDDLE],
  'aura-emberwyrm-back': [wyrm('fire', 'back'), 11, [0.5, 92 / 116]],
  'aura-emberwyrm-front': [wyrm('fire', 'front'), 11, [0.5, 92 / 116]],
  'aura-moonwhisper-ground': [
    wards('arcane', { radius: 46, points: 10, skip: 4, count: 10 }),
    8,
    MIDDLE,
  ],
  'aura-moonwhisper-back': [wisps('arcane', 'back'), 12, [0.5, 84 / 104]],
  'aura-moonwhisper-front': [wisps('arcane', 'front'), 12, [0.5, 84 / 104]],
  'aura-moonwhisper-halo': [halo('arcane'), 8, [0.5, 84 / 104]],
  'aura-dawn-rally-ground': [flare('gold'), 11, MIDDLE],
  'aura-dawn-rally-back': [mist('gold', 'back', { seed: 9 }), 11, [0.5, 84 / 104]],
  'aura-dawn-rally-front': [mist('gold', 'front', { seed: 9 }), 11, [0.5, 84 / 104]],
  'aura-clover-tea-ground': [flare('wind', { radius: 34 }), 9, MIDDLE],
  'aura-clover-tea-back': [mist('wind', 'back', { seed: 21 }), 9, [0.5, 84 / 104]],
  'aura-clover-tea-front': [mist('wind', 'front', { seed: 21 }), 9, [0.5, 84 / 104]],
  'aura-bulwark-ground': [wards('storm'), 10, MIDDLE],
  'aura-bulwark-back': [plates('storm', 'back'), 12, [0.5, 78 / 96]],
  'aura-bulwark-front': [plates('storm', 'front'), 12, [0.5, 78 / 96]],
  'bulwark-ring': [ring('storm', { width: 132, count: 8 }), 20, MIDDLE],
  'guard-spark': [impact('storm', { size: 76, count: 6, seed: 8, rays: 8 }), 22, MIDDLE],
  // Shield Bash
  ...eight('bash-wave', 24, (a) => wave('gold', a, { reach: 60, size: 140, count: 6 })),
  'bash-burst': [impact('gold', { size: 96, count: 6, seed: 12, rays: 14 }), 22, MIDDLE],
  'stun-stars': [stars('gold'), 12, MIDDLE],
  // Dawn Rally
  'rally-pillar': [pillar('gold', { width: 104, height: 170, count: 11 }), 18, [0.5, 148 / 170]],
  'rally-ring': [ring('gold', { width: 148, count: 8 }), 20, MIDDLE],
  'rally-rays': [rays('gold', { size: 132, count: 8, points: 14 }), 16, MIDDLE],
  // Lumen Nova
  'nova-burst': [explosion('lumen', { size: 200, count: 11, flat: 1.2 }), 22, [0.5, 0.6]],
  'nova-ring': [ring('lumen', { width: 244, count: 10 }), 24, MIDDLE],
  'nova-pillar': [
    pillar('lumen', { width: 116, height: 210, count: 12, bolts: 3 }),
    20,
    [0.5, 188 / 210],
  ],
  'nova-cracks': [cracks('lumen', { width: 200, height: 92, count: 9 }), 8, [0.5, 0.42]],
  // Gale Step
  'dash-ring': [ring('wind', { width: 84, count: 6 }), 24, MIDDLE],
  ...eight('dash-streak', 20, (a) => streak('wind', a)),
  'mote-ember': mote('fire', 'ember'),
  'mote-arcane': mote('arcane', 'spark'),
  'mote-storm': mote('storm', 'gem'),
  'mote-lumen': mote('lumen', 'spark'),
  'mote-gem': mote('lumen', 'gem'),
  'mote-gold': mote('gold', 'spark'),
  'mote-drop': mote('frost', 'gem'),
  'mote-petal': mote('petal', 'petal'),
  'mote-leaf': mote('wind', 'leaf'),
});
