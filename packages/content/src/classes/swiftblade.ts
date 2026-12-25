import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see docs/feature-roadmap.md. */
export const swiftblade: ClassDefinition = {
  id: 'swiftblade',
  name: 'Swiftblade',
  summary: 'One long blade, light feet, and cuts as quick as swallows.',
  role: 'Fast cuts in passing',
  look: {
    ...{ face: 'face-calm', eyes: 'sky', skin: 'porcelain' },
    ...{ hair: 'hair-ponytail', hairColour: 'sky' },
  },
  startGear: {
    ...{ weapon: 'reed-saber', body: 'swallow-coat', gloves: 'travel-gloves' },
    ...{ boots: 'travel-boots', 'accessory-1': 'swallow-tails' },
  },
  radius: 8,
  moveSpeed: 120,
  stats: { maxHp: 108, power: 20, defense: 4, criticalChance: 0.16 },
  basicAttack: {
    ...{ id: 'reed-cut', name: 'Attack', description: 'A light, long cut.' },
    ...{ startupMs: 90, recoveryMs: 180, cooldownMs: 0, reach: 52, arc: 110 },
    ...{ coefficient: 0.95, maxTargets: 2, knockback: 6, lunge: 8, sfxId: 'slash-1' },
  },
  dash: {
    ...{ id: 'swallow-step', name: 'Swallow Step' },
    description: 'A step so light that the grass stays up. Nothing can hit you while it lasts.',
    ...{ distance: 106, durationMs: 220, cooldownMs: 1200, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'skimming-cut', name: 'Skimming Cut' },
      description: 'You fly past like a swallow over water, and cut everything on your way.',
      ...{ startupMs: 160, recoveryMs: 340, cooldownMs: 4000, reach: 40, arc: 240 },
      ...{ coefficient: 2.2, maxTargets: 10, knockback: 6, lunge: 0 },
      combo: { strikes: 6, everyMs: 34, way: 132, once: true },
      sfxId: 'skimming-cut',
    },
    {
      ...{ id: 'three-swallows', name: 'Three Swallows' },
      description: 'Three long cuts, one after the other, always forward.',
      ...{ startupMs: 140, recoveryMs: 480, cooldownMs: 5500, reach: 68, arc: 150 },
      ...{ coefficient: 1.05, maxTargets: 6, knockback: 12, lunge: 6 },
      combo: { strikes: 3, everyMs: 150, way: 42 },
      sfxId: 'three-swallows',
    },
    {
      ...{ id: 'crosswind', name: 'Crosswind' },
      description: 'A cut that leaves the blade and flies on through everything.',
      ...{ startupMs: 220, recoveryMs: 240, cooldownMs: 6000 },
      ...far,
      ...{ coefficient: 1.9, maxTargets: 8, knockback: 24 },
      shot: { speed: 430, range: 220, radius: 24, count: 1, spread: 0 },
      sfxId: 'crosswind',
    },
    {
      ...{ id: 'still-water', name: 'Still Water' },
      description: 'One deep breath. For 10 seconds you see every weak spot, and walk faster.',
      ...{ startupMs: 260, recoveryMs: 180, cooldownMs: 20_000 },
      ...helps,
      buff: {
        ...{ durationMs: 10_000, damageTaken: 1, damageDealt: 1.1, healing: 0 },
        ...{ critical: 0.3, haste: 1.2 },
      },
      sfxId: 'still-water',
    },
    {
      ...{ id: 'hundred-wings', name: 'Hundred Wings' },
      description: 'The air around you is full of cuts, too many to count.',
      ...{ startupMs: 320, recoveryMs: 1000, cooldownMs: 15_000, reach: 92, arc: 360 },
      ...{ coefficient: 0.55, maxTargets: 12, knockback: 0, lunge: 0 },
      combo: { strikes: 9, everyMs: 95, way: 0 },
      sfxId: 'hundred-wings',
    },
  ],
};
