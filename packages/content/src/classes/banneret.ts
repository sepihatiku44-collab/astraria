import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see docs/feature-roadmap.md. */
export const banneret: ClassDefinition = {
  id: 'banneret',
  name: 'Banneret',
  summary: 'A knight with a sword as tall as a door, and a promise to keep.',
  role: 'Slow, wide and very heavy',
  look: {
    ...{ face: 'face-bold', eyes: 'amber', skin: 'bronze' },
    ...{ hair: 'hair-spiky', hairColour: 'coral' },
  },
  startGear: {
    ...{ weapon: 'oathcleaver', body: 'banner-plate', gloves: 'travel-gloves' },
    ...{ boots: 'travel-boots', 'accessory-1': 'banner-cloak' },
  },
  radius: 8,
  moveSpeed: 104,
  stats: { maxHp: 142, power: 23, defense: 8, criticalChance: 0.08 },
  basicAttack: {
    ...{ id: 'broad-swing', name: 'Attack', description: 'A slow swing that hits a whole crowd.' },
    ...{ startupMs: 230, recoveryMs: 290, cooldownMs: 0, reach: 68, arc: 170 },
    ...{ coefficient: 1.55, maxTargets: 5, knockback: 18, lunge: 8, sfxId: 'great-swing' },
  },
  dash: {
    ...{ id: 'shoulder-rush', name: 'Shoulder Rush' },
    description: 'Shoulder first, and through. Nothing can hit you while it lasts.',
    ...{ distance: 90, durationMs: 260, cooldownMs: 1700, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'oath-cleave', name: 'Oath Cleave' },
      description: 'The blade splits the ground, and the crack runs on. It stuns for 1 second.',
      ...{ startupMs: 380, recoveryMs: 320, cooldownMs: 5000 },
      ...far,
      ...{ coefficient: 2.6, maxTargets: 10, knockback: 8, stunMs: 1000 },
      shot: { speed: 420, range: 190, radius: 26, count: 1, spread: 0 },
      sfxId: 'oath-cleave',
    },
    {
      ...{ id: 'millwheel', name: 'Millwheel' },
      description: 'You turn with the sword and walk on. Everything near is pulled in.',
      ...{ startupMs: 260, recoveryMs: 900, cooldownMs: 8000, reach: 76, arc: 360 },
      ...{ coefficient: 0.85, maxTargets: 12, knockback: -14, lunge: 0 },
      combo: { strikes: 5, everyMs: 165, way: 64 },
      sfxId: 'millwheel',
    },
    {
      ...{ id: 'falling-gate', name: 'Falling Gate' },
      description: 'A long jump that ends on somebody. It stuns everything around for 1 second.',
      ...{ startupMs: 460, recoveryMs: 340, cooldownMs: 9000, reach: 74, arc: 360 },
      ...{ coefficient: 2.3, maxTargets: 10, knockback: 26, stunMs: 1000, lunge: 0 },
      leap: { range: 180, beyond: -16, takesMs: 300 },
      sfxId: 'falling-gate',
    },
    {
      ...{ id: 'unbowed', name: 'Unbowed' },
      description: 'For 9 seconds you take half the damage, and 4 HP come back every second.',
      ...{ startupMs: 260, recoveryMs: 200, cooldownMs: 20_000 },
      ...helps,
      buff: { durationMs: 9000, damageTaken: 0.5, damageDealt: 1, healing: 4 },
      sfxId: 'unbowed',
    },
    {
      ...{ id: 'last-verdict', name: 'Last Verdict' },
      description: 'A sword of light, as high as a tower, comes down before you.',
      ...{ startupMs: 620, recoveryMs: 420, cooldownMs: 16_000, reach: 138, arc: 130 },
      ...{ coefficient: 4.4, maxTargets: 14, knockback: 44, stunMs: 800, lunge: 8 },
      sfxId: 'last-verdict',
    },
  ],
};
