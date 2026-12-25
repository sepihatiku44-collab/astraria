import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const scout: ClassDefinition = {
  id: 'scout',
  name: 'Scout',
  summary: 'Quick feet, sharp eyes, and a falcon made of wind.',
  role: 'Fast arrows and traps',
  look: {
    ...{ face: 'face-lively', eyes: 'leaf', skin: 'honeyed' },
    ...{ hair: 'hair-ponytail', hairColour: 'chestnut' },
  },
  startGear: {
    ...{ weapon: 'willow-bow', offhand: 'feather-quiver', body: 'fern-jerkin' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 122,
  stats: { maxHp: 98, power: 19, defense: 3, criticalChance: 0.2 },
  basicAttack: {
    ...{ id: 'quick-shot', name: 'Attack', description: 'An arrow, and the next one after it.' },
    ...{ startupMs: 150, recoveryMs: 190, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.85, maxTargets: 1, knockback: 4, light: true },
    shot: { speed: 460, range: 225, radius: 6, count: 1, spread: 0 },
    sfxId: 'bow',
  },
  dash: {
    ...{ id: 'quickstep', name: 'Quickstep' },
    description: 'A long, quick step. Nothing can hit you while it lasts.',
    ...{ distance: 112, durationMs: 230, cooldownMs: 1200, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'piercing-shot', name: 'Piercing Shot' },
      description: 'An arrow full of wind that goes through everything on its way.',
      ...{ startupMs: 320, recoveryMs: 240, cooldownMs: 3500 },
      ...far,
      ...{ coefficient: 2.5, maxTargets: 8, knockback: 22 },
      shot: { speed: 640, range: 300, radius: 12, count: 1, spread: 0 },
      sfxId: 'piercing-shot',
    },
    {
      ...{ id: 'feather-fan', name: 'Feather Fan' },
      description: 'Five arrows at once, open like a fan.',
      ...{ startupMs: 200, recoveryMs: 240, cooldownMs: 5000 },
      ...far,
      ...{ coefficient: 1.1, maxTargets: 1, knockback: 14 },
      shot: { speed: 440, range: 190, radius: 8, count: 5, spread: 62 },
      sfxId: 'feather-fan',
    },
    {
      ...{ id: 'snare-trap', name: 'Snare Trap' },
      description: 'Waits at your feet for 14 seconds, and holds what steps on it.',
      ...{ startupMs: 200, recoveryMs: 180, cooldownMs: 7000 },
      ...far,
      ...{ coefficient: 1.7, maxTargets: 6 },
      slow: { share: 0, durationMs: 3000 },
      field: { range: 0, radius: 44, delayMs: 250, strikes: 1, everyMs: 400, waitsMs: 14_000 },
      sfxId: 'snare-trap',
    },
    {
      ...{ id: 'falcon-eye', name: 'Falcon Eye' },
      description: 'You see through the eyes of the falcon. 10 seconds of 35% more damage.',
      ...{ startupMs: 240, recoveryMs: 200, cooldownMs: 20_000 },
      ...helps,
      buff: { durationMs: 10_000, damageTaken: 1, damageDealt: 1.35, healing: 0 },
      sfxId: 'falcon-eye',
    },
    {
      ...{ id: 'falcon-rain', name: 'Falcon Rain' },
      description: 'The falcon dives, and a storm of arrows follows it.',
      ...{ startupMs: 420, recoveryMs: 340, cooldownMs: 15_000 },
      ...far,
      ...{ coefficient: 0.95, maxTargets: 12, knockback: 4 },
      field: { range: 220, radius: 80, delayMs: 420, strikes: 5, everyMs: 240 },
      sfxId: 'falcon-rain',
    },
  ],
};
