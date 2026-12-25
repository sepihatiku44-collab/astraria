import type { ClassDefinition } from '@aetheria/shared';
import { far } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const dawnkeeper: ClassDefinition = {
  id: 'dawnkeeper',
  name: 'Dawnkeeper',
  summary: 'Keeps the light on for everybody. Friends are braver nearby.',
  role: 'Shields and blessings for all',
  look: {
    ...{ face: 'face-gentle', eyes: 'amber', skin: 'peach' },
    ...{ hair: 'hair-bob', hairColour: 'honey' },
  },
  startGear: {
    ...{ weapon: 'lantern-crozier', body: 'vigil-robe', head: 'vigil-veil' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 106,
  stats: { maxHp: 110, power: 17, defense: 5, criticalChance: 0.06 },
  basicAttack: {
    ...{ id: 'wick-light', name: 'Attack', description: 'A little flame that knows the way.' },
    ...{ startupMs: 180, recoveryMs: 240, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.95, maxTargets: 1, knockback: 3, light: true },
    shot: { speed: 320, range: 190, radius: 9, count: 1, spread: 0 },
    sfxId: 'wick-light',
  },
  dash: {
    ...{ id: 'lantern-glide', name: 'Lantern Glide' },
    description: 'You glide after your own light. Nothing can hit you while it lasts.',
    ...{ distance: 92, durationMs: 270, cooldownMs: 1600, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'halo-toss', name: 'Halo Toss' },
      description: 'You throw your halo. It goes through everything on its way.',
      ...{ startupMs: 260, recoveryMs: 260, cooldownMs: 3600 },
      ...far,
      ...{ coefficient: 2, maxTargets: 8, knockback: 12 },
      shot: { speed: 330, range: 230, radius: 17, count: 1, spread: 0 },
      sfxId: 'halo-toss',
    },
    {
      ...{ id: 'feather-ward', name: 'Feather Ward' },
      description: 'Wings close around you and every friend near: half the damage for 7 seconds.',
      ...{ startupMs: 280, recoveryMs: 220, cooldownMs: 15_000 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      buff: { durationMs: 7000, damageTaken: 0.5, damageDealt: 1, healing: 0, radius: 130 },
      sfxId: 'feather-ward',
    },
    {
      ...{ id: 'morning-hymn', name: 'Morning Hymn' },
      description: 'You and friends near hit 25% harder, walk faster and heal, for 12 seconds.',
      ...{ startupMs: 340, recoveryMs: 240, cooldownMs: 20_000 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      buff: {
        ...{ durationMs: 12_000, damageTaken: 1, damageDealt: 1.25, healing: 2, haste: 1.15 },
        radius: 130,
      },
      sfxId: 'morning-hymn',
    },
    {
      ...{ id: 'telling-light', name: 'Telling Light' },
      description: 'Light that shows where it hurts: all hits on what stands in it do 25% more.',
      ...{ startupMs: 320, recoveryMs: 260, cooldownMs: 11_000 },
      ...far,
      ...{ coefficient: 0.6, maxTargets: 12, light: true },
      slow: { share: 0.6, durationMs: 1200 },
      breaks: { share: 1.25, durationMs: 4000 },
      field: { range: 200, radius: 78, delayMs: 180, strikes: 6, everyMs: 600 },
      sfxId: 'telling-light',
    },
    {
      ...{ id: 'second-morning', name: 'Second Morning' },
      description:
        'The sun comes up once more: friends are healed and kept safe, monsters are not.',
      ...{ startupMs: 560, recoveryMs: 420, cooldownMs: 22_000, reach: 140, arc: 360 },
      ...{ coefficient: 2.6, maxTargets: 16, knockback: 30, stunMs: 1000, lunge: 0 },
      heal: { coefficient: 3.4, radius: 150 },
      buff: { durationMs: 6000, damageTaken: 0.6, damageDealt: 1.1, healing: 4, radius: 150 },
      sfxId: 'second-morning',
    },
  ],
};
