import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const starsage: ClassDefinition = {
  id: 'starsage',
  name: 'Starsage',
  summary: 'Reads the sky, and now and then writes on it. Slow, and very wide.',
  role: 'Storms over a whole field',
  look: {
    ...{ face: 'face-gentle', eyes: 'silver', skin: 'porcelain' },
    ...{ hair: 'hair-flowing', hairColour: 'silver' },
  },
  startGear: {
    ...{ weapon: 'orrery-staff', offhand: 'little-moon', body: 'comet-robe' },
    ...{ head: 'comet-circlet', gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 98,
  stats: { maxHp: 88, power: 24, defense: 2, criticalChance: 0.1 },
  basicAttack: {
    ...{ id: 'star-seed', name: 'Attack', description: 'A slow star that bursts over a crowd.' },
    ...{ startupMs: 260, recoveryMs: 300, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 1.1, maxTargets: 4, knockback: 4, light: true },
    shot: { speed: 250, range: 210, radius: 9, count: 1, spread: 0, burst: 34 },
    sfxId: 'star-seed',
  },
  dash: {
    ...{ id: 'folded-sky', name: 'Folded Sky' },
    description: 'You fold the way in half. Nothing can hit you in between.',
    ...{ distance: 112, durationMs: 200, cooldownMs: 1900, sfxId: 'blink' },
  },
  skills: [
    {
      ...{ id: 'three-comets', name: 'Three Comets' },
      description: 'Three comets that part ways, and each bursts at what it meets.',
      ...{ startupMs: 380, recoveryMs: 300, cooldownMs: 4500 },
      ...far,
      ...{ coefficient: 1.6, maxTargets: 8, knockback: 14 },
      shot: { speed: 270, range: 230, radius: 11, count: 3, spread: 44, burst: 50 },
      sfxId: 'three-comets',
    },
    {
      ...{ id: 'deep-well', name: 'Deep Well' },
      description: 'A hole in the sky, on the ground. For 3 seconds it pulls everything in.',
      ...{ startupMs: 380, recoveryMs: 280, cooldownMs: 10_000 },
      ...far,
      ...{ coefficient: 0.45, maxTargets: 14, knockback: -26, light: true },
      slow: { share: 0.4, durationMs: 900 },
      field: { range: 210, radius: 92, delayMs: 200, strikes: 8, everyMs: 380 },
      sfxId: 'deep-well',
    },
    {
      ...{ id: 'thunderhead', name: 'Thunderhead' },
      description:
        'A storm stands over the field for 5 seconds, and its lightning counts them all.',
      ...{ startupMs: 420, recoveryMs: 300, cooldownMs: 13_000 },
      ...far,
      ...{ coefficient: 0.62, maxTargets: 14, light: true },
      field: { range: 210, radius: 104, delayMs: 400, strikes: 11, everyMs: 450 },
      sfxId: 'thunderhead',
    },
    {
      ...{ id: 'star-chart', name: 'Star Chart' },
      description:
        'The stars tell you where to aim: 35% stronger and more critical hits, 10 seconds.',
      ...{ startupMs: 280, recoveryMs: 220, cooldownMs: 20_000 },
      ...helps,
      buff: {
        ...{ durationMs: 10_000, damageTaken: 1, damageDealt: 1.35, healing: 0, critical: 0.15 },
      },
      sfxId: 'star-chart',
    },
    {
      ...{ id: 'nine-stars', name: 'Nine Stars' },
      description: 'Night falls on the field, and then the stars do.',
      ...{ startupMs: 620, recoveryMs: 420, cooldownMs: 18_000 },
      ...far,
      ...{ coefficient: 1.05, maxTargets: 16, knockback: 6, stunMs: 500 },
      field: { range: 230, radius: 124, delayMs: 700, strikes: 9, everyMs: 230 },
      sfxId: 'nine-stars',
    },
  ],
};
