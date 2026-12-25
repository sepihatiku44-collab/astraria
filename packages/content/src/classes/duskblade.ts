import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see docs/feature-roadmap.md. */
export const duskblade: ClassDefinition = {
  id: 'duskblade',
  name: 'Duskblade',
  summary: 'Somebody was here. Now they are behind you.',
  role: 'Hides, and strikes from behind',
  look: {
    ...{ face: 'face-gentle', eyes: 'violet', skin: 'porcelain' },
    ...{ hair: 'hair-bob', hairColour: 'raven' },
  },
  startGear: {
    ...{ weapon: 'whisper-dirk', offhand: 'echo-dirk', body: 'evening-garb' },
    ...{ head: 'evening-cowl', gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 126,
  stats: { maxHp: 94, power: 21, defense: 3, criticalChance: 0.2 },
  basicAttack: {
    ...{ id: 'quiet-cut', name: 'Attack', description: 'A small cut. From behind it hurts more.' },
    ...{ startupMs: 80, recoveryMs: 180, cooldownMs: 0, reach: 42, arc: 110 },
    ...{ coefficient: 0.92, maxTargets: 1, knockback: 4, lunge: 6, ambush: 1.4 },
    sfxId: 'slash-1',
  },
  dash: {
    ...{ id: 'smoke-step', name: 'Smoke Step' },
    description: 'Only smoke is left where you stood. Nothing can hit you while it lasts.',
    ...{ distance: 108, durationMs: 200, cooldownMs: 1100, sfxId: 'smoke' },
  },
  skills: [
    {
      ...{ id: 'thrown-thorns', name: 'Thrown Thorns' },
      description: 'Three thin knives. Whoever they hit is slow for 2 seconds.',
      ...{ startupMs: 160, recoveryMs: 220, cooldownMs: 4000 },
      ...far,
      ...{ coefficient: 0.95, maxTargets: 1, knockback: 4 },
      slow: { share: 0.5, durationMs: 2000 },
      shot: { speed: 520, range: 210, radius: 8, count: 3, spread: 28 },
      sfxId: 'thrown-thorns',
    },
    {
      ...{ id: 'behind-you', name: 'Behind You' },
      description: 'You are gone, and stand behind your target. From behind it hits 60% harder.',
      ...{ startupMs: 200, recoveryMs: 240, cooldownMs: 6000, reach: 46, arc: 140 },
      ...{ coefficient: 2.1, maxTargets: 1, knockback: 6, lunge: 0, ambush: 1.6 },
      leap: { range: 190, beyond: 24, takesMs: 0 },
      sfxId: 'behind-you',
    },
    {
      ...{ id: 'dusk-mist', name: 'Dusk Mist' },
      description: 'A cloud of evening rises around you, hurts and slows what is in it.',
      ...{ startupMs: 200, recoveryMs: 200, cooldownMs: 10_000 },
      ...far,
      ...{ coefficient: 0.5, maxTargets: 12, light: true },
      slow: { share: 0.4, durationMs: 700 },
      field: { range: 0, radius: 86, delayMs: 150, strikes: 8, everyMs: 450 },
      sfxId: 'dusk-mist',
    },
    {
      ...{ id: 'veil-of-dusk', name: 'Veil of Dusk' },
      description: 'No monster sees you for 7 seconds, or until your next blow.',
      ...{ startupMs: 200, recoveryMs: 140, cooldownMs: 18_000 },
      ...helps,
      buff: {
        ...{ durationMs: 7000, damageTaken: 1, damageDealt: 1, healing: 0 },
        ...{ haste: 1.25, hidden: true },
      },
      sfxId: 'veil-of-dusk',
    },
    {
      ...{ id: 'last-light', name: 'Last Light' },
      description: 'The sky goes dark. One cut from behind, and the light is out.',
      ...{ startupMs: 460, recoveryMs: 420, cooldownMs: 15_000, reach: 64, arc: 200 },
      ...{ coefficient: 4.3, maxTargets: 3, knockback: 10, lunge: 0, ambush: 1.5 },
      leap: { range: 210, beyond: 26, takesMs: 0 },
      sfxId: 'last-light',
    },
  ],
};
