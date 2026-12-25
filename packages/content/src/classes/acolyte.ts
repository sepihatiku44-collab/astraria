import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const acolyte: ClassDefinition = {
  id: 'acolyte',
  name: 'Acolyte',
  summary: 'Speaks with light and flowers. Friends stay on their feet nearby.',
  role: 'Healing light and thorns',
  look: {
    ...{ face: 'face-gentle', eyes: 'rose', skin: 'porcelain' },
    ...{ hair: 'hair-flowing', hairColour: 'rose' },
  },
  startGear: {
    ...{ weapon: 'lily-staff', body: 'lily-habit' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 110,
  stats: { maxHp: 104, power: 18, defense: 4, criticalChance: 0.08 },
  basicAttack: {
    ...{ id: 'glimmer', name: 'Attack', description: 'A small light that flies to its target.' },
    ...{ startupMs: 170, recoveryMs: 230, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.9, maxTargets: 1, knockback: 3, light: true },
    shot: { speed: 330, range: 190, radius: 8, count: 1, spread: 0 },
    sfxId: 'glimmer',
  },
  dash: {
    ...{ id: 'petal-drift', name: 'Petal Drift' },
    description: 'You drift away like a petal. Nothing can hit you while it lasts.',
    ...{ distance: 90, durationMs: 280, cooldownMs: 1600, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'lumen-bolt', name: 'Lumen Bolt' },
      description: 'A great light that bursts into petals where it lands.',
      ...{ startupMs: 280, recoveryMs: 260, cooldownMs: 3200 },
      ...far,
      ...{ coefficient: 2.3, maxTargets: 5, knockback: 18 },
      shot: { speed: 300, range: 230, radius: 11, count: 1, spread: 0, burst: 38 },
      sfxId: 'lumen-bolt',
    },
    {
      ...{ id: 'mending-bloom', name: 'Mending Bloom' },
      description: 'A lotus opens around you. You and everyone near get HP back.',
      ...{ startupMs: 320, recoveryMs: 260, cooldownMs: 9000 },
      ...helps,
      heal: { coefficient: 2.3, radius: 110 },
      sfxId: 'mending-bloom',
    },
    {
      ...{ id: 'thorn-garden', name: 'Thorn Garden' },
      description: 'Roses break out of the ground and hold everything for 2 seconds.',
      ...{ startupMs: 300, recoveryMs: 260, cooldownMs: 8000 },
      ...far,
      ...{ coefficient: 0.8, maxTargets: 8 },
      slow: { share: 0, durationMs: 2000 },
      field: { range: 200, radius: 58, delayMs: 160, strikes: 3, everyMs: 420 },
      sfxId: 'thorn-garden',
    },
    {
      ...{ id: 'sanctuary-pulse', name: 'Sanctuary Pulse' },
      description: 'Holy ground for 6 seconds: it heals friends and burns monsters.',
      ...{ startupMs: 320, recoveryMs: 260, cooldownMs: 16_000 },
      ...far,
      ...{ coefficient: 0.6, maxTargets: 8, light: true },
      heal: { coefficient: 0.4, radius: 84 },
      field: { range: 0, radius: 84, delayMs: 60, strikes: 7, everyMs: 950 },
      sfxId: 'sanctuary-pulse',
    },
    {
      ...{ id: 'dawnfall', name: 'Dawnfall' },
      description: 'Pillars of morning light fall from the sky and stun what they hit.',
      ...{ startupMs: 460, recoveryMs: 360, cooldownMs: 15_000 },
      ...far,
      ...{ coefficient: 3.4, maxTargets: 12, knockback: 26, stunMs: 1000 },
      field: { range: 210, radius: 82, delayMs: 380, strikes: 1, everyMs: 400 },
      sfxId: 'dawnfall',
    },
  ],
};
