import type { ClassDefinition } from '@aetheria/shared';
import { far } from './parts';

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const stillfist: ClassDefinition = {
  id: 'stillfist',
  name: 'Stillfist',
  summary: 'Breathes in, breathes out, and the wall is open.',
  role: 'Fists that break a guard',
  look: {
    ...{ face: 'face-calm', eyes: 'leaf', skin: 'honeyed' },
    ...{ hair: 'hair-spiky', hairColour: 'chestnut' },
  },
  startGear: {
    ...{ weapon: 'river-wraps', body: 'temple-gi' },
    ...{ boots: 'travel-boots', 'accessory-1': 'bead-string' },
  },
  radius: 8,
  moveSpeed: 120,
  stats: { maxHp: 126, power: 19, defense: 6, criticalChance: 0.12 },
  basicAttack: {
    ...{ id: 'open-palm', name: 'Attack', description: 'Left, right, and a kick to end it.' },
    ...{ startupMs: 90, recoveryMs: 400, cooldownMs: 0, reach: 46, arc: 120 },
    ...{ coefficient: 0.42, maxTargets: 2, knockback: 3, lunge: 5, sfxId: 'palm' },
    combo: { strikes: 3, everyMs: 115, way: 6 },
  },
  dash: {
    ...{ id: 'reed-bend', name: 'Reed Bend' },
    description: 'You bend, and the blow goes by. Nothing can hit you while it lasts.',
    ...{ distance: 98, durationMs: 220, cooldownMs: 1500, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'stonebreaker', name: 'Stonebreaker' },
      description: 'One fist opens the guard: for 6 seconds all hits on them hurt 30% more.',
      ...{ startupMs: 280, recoveryMs: 280, cooldownMs: 5500, reach: 62, arc: 100 },
      ...{ coefficient: 2.2, maxTargets: 4, knockback: 16, stunMs: 700, lunge: 26 },
      breaks: { share: 1.3, durationMs: 6000 },
      sfxId: 'stonebreaker',
    },
    {
      ...{ id: 'willow-kicks', name: 'Willow Kicks' },
      description: 'Six kicks that turn like a willow in a storm, and you go with them.',
      ...{ startupMs: 160, recoveryMs: 760, cooldownMs: 6000, reach: 62, arc: 360 },
      ...{ coefficient: 0.62, maxTargets: 10, knockback: 5, lunge: 0 },
      combo: { strikes: 6, everyMs: 105, way: 84 },
      sfxId: 'willow-kicks',
    },
    {
      ...{ id: 'still-breath', name: 'Still Breath' },
      description: 'You alone get HP back, and more every second. For 8 seconds you are quicker.',
      ...{ startupMs: 320, recoveryMs: 220, cooldownMs: 16_000 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      heal: { coefficient: 1.8, radius: 0 },
      buff: { durationMs: 8000, damageTaken: 0.8, damageDealt: 1, healing: 3, tempo: 1.25 },
      sfxId: 'still-breath',
    },
    {
      ...{ id: 'temple-bell', name: 'Temple Bell' },
      description: 'A great bell of light rings around you. What hears it is stunned.',
      ...{ startupMs: 360, recoveryMs: 340, cooldownMs: 10_000, reach: 98, arc: 360 },
      ...{ coefficient: 1.9, maxTargets: 12, knockback: 30, stunMs: 1200, lunge: 0 },
      sfxId: 'temple-bell',
    },
    {
      ...{ id: 'thousand-palms', name: 'Thousand Palms' },
      description: 'You are there in one step. Ten palms, and the last is as big as a house.',
      ...{ startupMs: 340, recoveryMs: 1240, cooldownMs: 15_000, reach: 84, arc: 200 },
      ...{ coefficient: 0.62, maxTargets: 10, knockback: 2, lunge: 0 },
      leap: { range: 170, beyond: -30, takesMs: 140 },
      combo: { strikes: 10, everyMs: 95, way: 0 },
      sfxId: 'thousand-palms',
    },
  ],
};
