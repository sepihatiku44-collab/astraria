import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const apprentice: ClassDefinition = {
  id: 'apprentice',
  name: 'Apprentice',
  summary: 'Fire, frost and thunder in one small book. Handle with care.',
  role: 'Great magic, thin armour',
  look: {
    ...{ face: 'face-bold', eyes: 'violet', skin: 'peach' },
    ...{ hair: 'hair-bob', hairColour: 'lavender' },
  },
  startGear: {
    ...{ weapon: 'spark-rod', offhand: 'pocket-grimoire', body: 'dusk-coat' },
    ...{ head: 'stargazer-hat', gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 108,
  stats: { maxHp: 90, power: 22, defense: 2, criticalChance: 0.1 },
  basicAttack: {
    ...{ id: 'star-dart', name: 'Attack', description: 'A tiny star with a temper.' },
    ...{ startupMs: 180, recoveryMs: 240, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.9, maxTargets: 1, knockback: 3, light: true },
    shot: { speed: 350, range: 200, radius: 8, count: 1, spread: 0 },
    sfxId: 'star-dart',
  },
  dash: {
    ...{ id: 'blink-step', name: 'Blink Step' },
    description: 'Here, and then there. Nothing can hit you in between.',
    ...{ distance: 104, durationMs: 170, cooldownMs: 1700, sfxId: 'blink' },
  },
  skills: [
    {
      ...{ id: 'ember-orb', name: 'Ember Orb' },
      description: 'A ball of fire that bursts at the first thing it meets.',
      ...{ startupMs: 320, recoveryMs: 260, cooldownMs: 3600 },
      ...far,
      ...{ coefficient: 2.3, maxTargets: 8, knockback: 26 },
      shot: { speed: 250, range: 230, radius: 12, count: 1, spread: 0, burst: 54 },
      sfxId: 'ember-orb',
    },
    {
      ...{ id: 'arc-lightning', name: 'Arc Lightning' },
      description: 'Lightning that jumps from one monster to the next, up to five times.',
      ...{ startupMs: 260, recoveryMs: 260, cooldownMs: 5500 },
      ...{ reach: 210, arc: 130, knockback: 6, lunge: 0 },
      ...{ coefficient: 2, maxTargets: 5, stunMs: 700 },
      chain: { jump: 110, keeps: 0.85 },
      sfxId: 'arc-lightning',
    },
    {
      ...{ id: 'frost-ring', name: 'Frost Ring' },
      description: 'Ice breaks out around you. What it hits walks slowly for 4 seconds.',
      ...{ startupMs: 260, recoveryMs: 280, cooldownMs: 8000 },
      ...{ reach: 92, arc: 360, knockback: 20, lunge: 0 },
      ...{ coefficient: 1.7, maxTargets: 12 },
      slow: { share: 0.4, durationMs: 4000 },
      sfxId: 'frost-ring',
    },
    {
      ...{ id: 'star-veil', name: 'Star Veil' },
      description: 'Stars circle you. 8 seconds of 35% less damage and 15% stronger magic.',
      ...{ startupMs: 240, recoveryMs: 200, cooldownMs: 18_000 },
      ...helps,
      buff: { durationMs: 8000, damageTaken: 0.65, damageDealt: 1.15, healing: 0 },
      sfxId: 'star-veil',
    },
    {
      ...{ id: 'falling-star', name: 'Falling Star' },
      description: 'You ask the sky for a star, and it says yes.',
      ...{ startupMs: 520, recoveryMs: 380, cooldownMs: 16_000 },
      ...far,
      ...{ coefficient: 4, maxTargets: 12, knockback: 40, stunMs: 1000 },
      field: { range: 220, radius: 92, delayMs: 620, strikes: 1, everyMs: 400 },
      sfxId: 'falling-star',
    },
  ],
};
