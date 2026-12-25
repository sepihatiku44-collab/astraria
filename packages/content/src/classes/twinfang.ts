import type { ClassDefinition } from '@aetheria/shared';
import { far, helps } from './parts';

/** Prototype numbers. They will be tuned from play, see docs/feature-roadmap.md. */
export const twinfang: ClassDefinition = {
  id: 'twinfang',
  name: 'Twinfang',
  summary: 'Two short blades that never wait for each other.',
  role: 'Many small, wild cuts',
  look: {
    ...{ face: 'face-lively', eyes: 'rose', skin: 'honeyed' },
    ...{ hair: 'hair-twin-tails', hairColour: 'coral' },
  },
  startGear: {
    ...{ weapon: 'right-fang', offhand: 'left-fang', body: 'ember-vest', head: 'fang-band' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 124,
  stats: { maxHp: 104, power: 18, defense: 4, criticalChance: 0.15 },
  basicAttack: {
    ...{ id: 'twin-bite', name: 'Attack', description: 'Right and left, almost at once.' },
    ...{ startupMs: 80, recoveryMs: 220, cooldownMs: 0, reach: 42, arc: 120 },
    ...{ coefficient: 0.54, maxTargets: 2, knockback: 4, lunge: 6 },
    combo: { strikes: 2, everyMs: 100, way: 4 },
    sfxId: 'slash-1',
  },
  dash: {
    ...{ id: 'pounce', name: 'Pounce' },
    description: 'A jump like a cat. Nothing can hit you while it lasts.',
    ...{ distance: 104, durationMs: 210, cooldownMs: 1100, sfxId: 'dash' },
  },
  skills: [
    {
      ...{ id: 'fang-flurry', name: 'Fang Flurry' },
      description: 'Six quick bites, step by step.',
      ...{ startupMs: 120, recoveryMs: 560, cooldownMs: 4000, reach: 52, arc: 140 },
      ...{ coefficient: 0.55, maxTargets: 4, knockback: 3, lunge: 4 },
      combo: { strikes: 6, everyMs: 82, way: 36 },
      sfxId: 'fang-flurry',
    },
    {
      ...{ id: 'cross-rend', name: 'Cross Rend' },
      description: 'Both blades at once, crosswise. The wound slows for 3 seconds.',
      ...{ startupMs: 200, recoveryMs: 280, cooldownMs: 5500, reach: 62, arc: 150 },
      ...{ coefficient: 2.3, maxTargets: 6, knockback: 20, lunge: 18 },
      slow: { share: 0.5, durationMs: 3000 },
      sfxId: 'cross-rend',
    },
    {
      ...{ id: 'whirling-fangs', name: 'Whirling Fangs' },
      description: 'Two blades of fire fly out and saw through everything.',
      ...{ startupMs: 180, recoveryMs: 240, cooldownMs: 6000 },
      ...far,
      ...{ coefficient: 1.2, maxTargets: 8, knockback: 10 },
      shot: { speed: 340, range: 200, radius: 16, count: 2, spread: 26 },
      sfxId: 'whirling-fangs',
    },
    {
      ...{ id: 'wild-tempo', name: 'Wild Tempo' },
      description: 'Your heart runs ahead. For 10 seconds you attack 40% faster.',
      ...{ startupMs: 220, recoveryMs: 180, cooldownMs: 20_000 },
      ...helps,
      buff: {
        ...{ durationMs: 10_000, damageTaken: 1, damageDealt: 1, healing: 0 },
        ...{ tempo: 1.4, haste: 1.12 },
      },
      sfxId: 'wild-tempo',
    },
    {
      ...{ id: 'dance-of-embers', name: 'Dance of Embers' },
      description: 'You spin through the crowd, and sparks fly wherever you have been.',
      ...{ startupMs: 280, recoveryMs: 1080, cooldownMs: 15_000, reach: 72, arc: 360 },
      ...{ coefficient: 0.46, maxTargets: 12, knockback: 0, lunge: 0 },
      combo: { strikes: 12, everyMs: 80, way: 84 },
      sfxId: 'dance-of-embers',
    },
  ],
};
