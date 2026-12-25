import type { ClassDefinition, HelperDefinition } from '@aetheria/shared';
import { far } from './parts';

const bramble: HelperDefinition = {
  ...{ id: 'bramble-fox', name: 'Bramble', radius: 7, moveSpeed: 156, sees: 210 },
  attack: {
    ...{ id: 'fox-bite', name: 'Bite', description: 'Small teeth, big heart.' },
    ...{ startupMs: 220, recoveryMs: 220, cooldownMs: 520, reach: 36, arc: 150 },
    ...{ coefficient: 0.62, maxTargets: 2, knockback: 4, lunge: 0, light: true },
    sfxId: 'fox-bite',
  },
};
const elderBramble: HelperDefinition = {
  ...{ id: 'elder-bramble', name: 'Elder Bramble', radius: 8, moveSpeed: 168, sees: 230 },
  eager: true,
  attack: {
    ...{ id: 'elder-swipe', name: 'Swipe', description: 'The forest has claws.' },
    ...{ startupMs: 280, recoveryMs: 260, cooldownMs: 420, reach: 72, arc: 200 },
    ...{ coefficient: 1.35, maxTargets: 8, knockback: 12, stunMs: 250, lunge: 0 },
    sfxId: 'elder-swipe',
  },
};

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const beastfriend: ClassDefinition = {
  id: 'beastfriend',
  name: 'Beastfriend',
  summary: 'Never alone: Bramble the fox walks and fights beside them.',
  role: 'Fights together with a fox',
  look: {
    ...{ face: 'face-lively', eyes: 'leaf', skin: 'honeyed' },
    ...{ hair: 'hair-windblown', hairColour: 'chestnut' },
  },
  startGear: {
    ...{ weapon: 'acorn-sling', body: 'thicket-coat', head: 'fox-hood' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 114,
  stats: { maxHp: 114, power: 17, defense: 5, criticalChance: 0.08 },
  basicAttack: {
    ...{ id: 'acorn-shot', name: 'Attack', description: 'An acorn, thrown with love.' },
    ...{ startupMs: 160, recoveryMs: 240, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.72, maxTargets: 1, knockback: 3, light: true },
    shot: { speed: 350, range: 185, radius: 8, count: 1, spread: 0 },
    sfxId: 'acorn-shot',
  },
  dash: {
    ...{ id: 'hare-hop', name: 'Hare Hop' },
    description: 'You jump away like a hare. Nothing can hit you while it lasts.',
    ...{ distance: 100, durationMs: 250, cooldownMs: 1500, sfxId: 'hare-hop' },
  },
  companion: bramble,
  skills: [
    {
      ...{ id: 'fetch', name: 'Fetch!' },
      description: 'Bramble jumps to a monster far away and bites hard. It is stunned.',
      ...{ startupMs: 160, recoveryMs: 180, cooldownMs: 3800 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      orders: {
        range: 230,
        attack: {
          ...{ id: 'fox-pounce', name: 'Pounce', description: 'Fetched.' },
          ...{ startupMs: 260, recoveryMs: 200, cooldownMs: 0, reach: 48, arc: 360 },
          ...{ coefficient: 2.3, maxTargets: 4, knockback: 12, stunMs: 800, lunge: 0 },
          leap: { range: 330, beyond: -10, takesMs: 220 },
          sfxId: 'fox-pounce',
        },
      },
      sfxId: 'fetch',
    },
    {
      ...{ id: 'hedgehog-roll', name: 'Hedgehog Roll' },
      description: 'Three hedgehogs roll through everything in front of you.',
      ...{ startupMs: 260, recoveryMs: 240, cooldownMs: 5200 },
      ...far,
      ...{ coefficient: 1.25, maxTargets: 6, knockback: 14 },
      shot: { speed: 270, range: 215, radius: 14, count: 3, spread: 44 },
      sfxId: 'hedgehog-roll',
    },
    {
      ...{ id: 'honey-treat', name: 'Honey Treat' },
      description: 'Honey for everybody near: it heals, and Bramble is 50% faster for 8 seconds.',
      ...{ startupMs: 300, recoveryMs: 220, cooldownMs: 15_000 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      heal: { coefficient: 1.5, radius: 120 },
      buff: {
        ...{ durationMs: 8000, damageTaken: 0.85, damageDealt: 1.1, healing: 2, haste: 1.1 },
        radius: 120,
      },
      orders: { range: 0, hurry: { share: 1.5, durationMs: 8000 } },
      sfxId: 'honey-treat',
    },
    {
      ...{ id: 'kites-above', name: 'Kites Above' },
      description: 'Kites dive one after the other. All hits on their prey do 20% more.',
      ...{ startupMs: 260, recoveryMs: 260, cooldownMs: 9000 },
      ...far,
      ...{ coefficient: 0.85, maxTargets: 8, knockback: 4 },
      breaks: { share: 1.2, durationMs: 4000 },
      field: { range: 210, radius: 62, delayMs: 380, strikes: 4, everyMs: 260 },
      sfxId: 'kites-above',
    },
    {
      ...{ id: 'wild-heart', name: 'Wild Heart' },
      description: 'Bramble grows as old as the forest for 13 seconds, and begins with a roar.',
      ...{ startupMs: 560, recoveryMs: 400, cooldownMs: 26_000, reach: 132, arc: 360 },
      ...{ coefficient: 2.3, maxTargets: 16, knockback: 28, stunMs: 1000, lunge: 0 },
      calls: { helper: elderBramble, count: 1, lastsMs: 13_000, instead: true },
      sfxId: 'wild-heart',
    },
  ],
};
