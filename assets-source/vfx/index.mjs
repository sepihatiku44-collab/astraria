// Which effects exist, for whom, and how fast they play. id: [frames, frames per second, pivot].
import * as fx from './effects.mjs';
import * as things from './things.mjs';

const CENTER = [0.5, 0.5];
/** For pictures that stand on the ground: how many pixels are below it. */
const ground = (list, below) => [0.5, 1 - below / list[0].height];
const still = (list, rate, pivot = CENTER) => [list, rate, pivot];
const standing = (list, rate, below) => [list, rate, ground(list, below)];

/** What everyone needs. Loaded with the game. */
const common = () => ({
  'air-ring': still(things.airRing('gold'), 18),
  'mote-gold': still(things.motes('gold', 'spark'), 10),
  'mote-storm': still(things.motes('storm', 'zig'), 10),
  'impact-gold': still(fx.impact('gold', { size: 60 }), 22),
  'impact-hurt': still(fx.impact('fire', { size: 64, seed: 3 }), 22),
  'glow-gold': still(fx.glow('gold'), 10),
  'gold-circle': still(fx.circle('gold', { radius: 70, points: 8 }), 12),
});

/** One file for each class ID, loaded when the class is chosen. */
const classes = {
  warrior: () => ({
    'warrior-arc-1': still(fx.slash('storm', { from: -140, to: 70, thick: 30, radius: 60 }), 20),
    'warrior-arc-2': still(
      fx.slash('storm', { from: 130, to: -95, thick: 30, radius: 60, seed: 7 }),
      20,
    ),
    'warrior-arc-3': still(
      fx.slash('gold', { from: -165, to: 85, thick: 40, radius: 72, size: 176, count: 6 }),
      20,
    ),
    'warrior-whirl-a': still(
      fx.slash('storm', {
        from: -170,
        to: 165,
        thick: 34,
        radius: 84,
        squeeze: 0.34,
        size: 190,
        count: 5,
      }),
      26,
    ),
    'warrior-whirl-b': still(
      fx.slash('gold', {
        from: -40,
        to: 290,
        thick: 24,
        radius: 92,
        squeeze: 0.3,
        size: 200,
        count: 5,
        seed: 9,
      }),
      26,
    ),
    'storm-bolt-a': standing(fx.lightning('storm', 1), 15, 16),
    'storm-bolt-b': standing(fx.lightning('storm', 4), 15, 16),
    'storm-bolt-c': standing(fx.lightning('storm', 9), 15, 16),
    'storm-crackle': still(fx.crackle('storm', 1), 18),
    'storm-aura': standing(fx.aura('storm'), 14, 10),
    'storm-circle': still(fx.circle('storm', { radius: 84, points: 5 }), 12),
    'storm-pillar': standing(fx.pillar('storm', { bolts: 3, width: 200 }), 14, 22),
    'storm-wave': standing(fx.shockwave('storm', { width: 330 }), 18, 16),
    'storm-cracks': still(things.cracks('storm'), 9),
    'storm-impact': still(fx.impact('storm'), 22),
    'gold-aura': standing(fx.aura('gold', { seed: 4 }), 14, 10),
    'gold-wave': standing(fx.shockwave('gold', { width: 250, seed: 8 }), 18, 16),
    'gold-pillar': standing(fx.pillar('gold', { width: 120, height: 190, count: 9 }), 16, 22),
    'glow-storm': still(fx.glow('storm', { size: 240 }), 10),
  }),
  mage: () => ({
    'arcane-bolt': still(fx.missile('arcane'), 16),
    'arcane-orb': still(fx.missile('arcane', { width: 84, height: 44, seed: 5 }), 16),
    'arcane-impact': still(fx.impact('arcane'), 22),
    'arcane-aura': standing(fx.aura('arcane', { seed: 6 }), 14, 10),
    'arcane-circle': still(fx.circle('arcane', { radius: 84, points: 7 }), 12),
    'arcane-sky': still(fx.circle('arcane', { radius: 100, points: 6, tilt: 2.5, seed: 6 }), 12),
    'mote-arcane': still(things.motes('arcane', 'gem'), 10),
    'frost-crystal-a': standing(things.crystals(1), 11, 8),
    'frost-crystal-b': standing(things.crystals(2, { spikes: 6 }), 11, 8),
    'frost-crystal-c': standing(things.crystals(5, { spikes: 5, width: 90, height: 80 }), 11, 8),
    'frost-circle': still(fx.circle('frost', { radius: 92, points: 6, seed: 3 }), 12),
    'frost-wave': standing(fx.shockwave('frost', { width: 330, seed: 5 }), 16, 16),
    'frost-burst': still(fx.explosion('frost', { size: 170, seed: 11, count: 10 }), 18, [0.5, 0.6]),
    'frost-impact': still(fx.impact('frost', { rays: 6, seed: 4 }), 22),
    'mote-frost': still(things.motes('frost', 'flake'), 8),
    'fire-star': still(things.fallingStar('fire'), 16, [1 - 33 / 190, 1 - 33 / 190]),
    'fire-explosion': still(fx.explosion('fire', { size: 270 }), 15, [0.5, 0.6]),
    'fire-blast': still(fx.explosion('fire', { size: 150, seed: 9, count: 11 }), 17, [0.5, 0.6]),
    'fire-pillar': standing(fx.pillar('fire', { width: 130, height: 200, seed: 6 }), 15, 22),
    'fire-flames': standing(fx.flames('fire'), 14, 6),
    'fire-wave': standing(fx.shockwave('fire', { width: 360, seed: 2 }), 16, 16),
    'fire-cracks': still(things.cracks('fire', { seed: 8 }), 7),
    'fire-impact': still(fx.impact('fire'), 22),
    'mote-fire': still(things.motes('fire', 'ember'), 9),
    'glow-arcane': still(fx.glow('arcane', { size: 220 }), 10),
    'glow-fire': still(fx.glow('fire', { size: 280 }), 10),
    'glow-frost': still(fx.glow('frost', { size: 240 }), 10),
  }),
  assassin: () => ({
    'petal-arc-1': still(
      fx.slash('petal', { from: -130, to: 60, thick: 22, radius: 56, count: 5 }),
      26,
    ),
    'petal-arc-2': still(
      fx.slash('arcane', { from: 110, to: -80, thick: 22, radius: 56, count: 5, seed: 6 }),
      26,
    ),
    'petal-arc-3': still(
      fx.slash('petal', {
        from: -165,
        to: 80,
        thick: 32,
        radius: 68,
        count: 6,
        size: 166,
        seed: 3,
      }),
      24,
    ),
    'petal-arc-4': still(
      fx.slash('arcane', {
        from: 140,
        to: -110,
        thick: 28,
        radius: 62,
        count: 6,
        size: 166,
        seed: 8,
      }),
      24,
    ),
    'petal-cut-a': still(fx.cut('petal', -32), 20),
    'petal-cut-b': still(fx.cut('arcane', 28), 20),
    'petal-cut-c': still(fx.cut('petal', -72, { length: 190 }), 20),
    'petal-cut-d': still(fx.cut('petal', 4, { length: 270 }), 20),
    'petal-cut-e': still(fx.cut('arcane', 62, { length: 200 }), 20),
    'petal-burst': still(fx.explosion('petal', { size: 210, seed: 12 }), 17, [0.5, 0.6]),
    'petal-circle': still(fx.circle('petal', { radius: 78, points: 5, seed: 4 }), 12),
    'petal-aura': standing(fx.aura('petal', { seed: 11 }), 14, 10),
    'petal-wave': standing(fx.shockwave('petal', { width: 340, seed: 6 }), 18, 16),
    'petal-impact': still(fx.impact('petal', { rays: 6 }), 24),
    'mote-petal': still(things.motes('petal', 'petal'), 9),
    'glow-petal': still(fx.glow('petal', { size: 260 }), 10),
  }),
  archer: () => ({
    'wind-arrow': still(things.arrow('wind', 0), 14),
    'wind-arrow-up': still(things.arrow('wind', -62, { long: 60 }), 14),
    'wind-arrow-rain': still(things.arrow('wind', 68, { long: 62 }), 14),
    'wind-impact': still(fx.impact('wind', { rays: 7 }), 24),
    'wind-beam': still(fx.beam('wind', { length: 340 }), 18, [14 / 364, 0.5]),
    'wind-ring': still(fx.circle('wind', { radius: 34, points: 4, tilt: 1, count: 8 }), 14),
    'wind-circle': still(fx.circle('wind', { radius: 82, points: 4, seed: 2 }), 12),
    'wind-aura': standing(fx.aura('wind', { seed: 3 }), 14, 10),
    'wind-falcon': still(things.falcon('wind'), 13, [0.52, 0.56]),
    'wind-dive': still(
      things.falcon('wind', { pitch: 0.85, dive: true, count: 3 }),
      14,
      [0.52, 0.56],
    ),
    'wind-burst': still(fx.explosion('wind', { size: 230, seed: 4 }), 17, [0.5, 0.6]),
    'wind-wave': standing(fx.shockwave('wind', { width: 340, seed: 9 }), 18, 16),
    'wind-flash': still(fx.impact('wind', { size: 120, rays: 12, seed: 5 }), 20),
    'mote-wind': still(things.motes('wind', 'leaf'), 9),
    'glow-wind': still(fx.glow('wind', { size: 260 }), 10),
  }),
  priest: () => ({
    'bloom-spark': still(fx.missile('bloom', { width: 48, height: 30, seed: 4 }), 16),
    'bloom-impact': still(fx.impact('bloom', { rays: 8, seed: 6 }), 22),
    'bloom-ring': standing(fx.shockwave('bloom', { width: 300, seed: 4 }), 16, 16),
    'bloom-circle': still(fx.circle('bloom', { radius: 88, points: 8, seed: 5 }), 12),
    'bloom-aura': standing(fx.aura('gold', { seed: 12 }), 14, 10),
    'bloom-rays': still(fx.rays('gold'), 10),
    'bloom-pillar': standing(fx.pillar('bloom', { width: 110, height: 230, seed: 8 }), 14, 22),
    'bloom-lotus': standing(things.lotus('bloom'), 9, 14),
    'bloom-burst': still(fx.explosion('bloom', { size: 220, seed: 15 }), 16, [0.5, 0.6]),
    'mote-bloom': still(things.motes('bloom', 'petal'), 8),
    'glow-bloom': still(fx.glow('bloom', { size: 280 }), 10),
  }),
};

export const VFX = { common, ...classes };
