import type {
  ClassDefinition,
  GearDefinition,
  MapDefinition,
  MonsterDefinition,
  QuestDefinition,
} from '@aetheria/shared';
import type { GameEvent } from './events';
import { NO_INPUT, type PlayerInput } from './player';
import { createWorld, stepWorld, STEPS_PER_SECOND, type World } from './world';

/** A small world with round numbers, so tuning the real content breaks no test of the rules. */
const map: MapDefinition = {
  id: 'test-field',
  version: 1,
  name: 'Test field',
  ambienceId: 'wind',
  tileSize: 32,
  ground: [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~',
  ],
  spawn: { x: 100, y: 128 },
  props: [{ propId: 'pole', x: 200, y: 128 }],
  npcs: [{ npcId: 'someone', x: 60, y: 60 }],
  portals: [],
  monsterGroups: [{ id: 'one', monsterId: 'blob', x: 450, y: 128, count: 1, radius: 1 }],
};

const hero: ClassDefinition = {
  id: 'hero',
  name: 'Hero',
  summary: 'For tests.',
  role: 'For tests',
  startGear: { weapon: 'sword', body: 'coat' },
  look: { face: 'face', hair: 'hair', eyes: 'blue', skin: 'fair', hairColour: 'red' },
  radius: 8,
  moveSpeed: 100,
  stats: { maxHp: 100, power: 20, defense: 0, criticalChance: 0 },
  basicAttack: {
    ...{ id: 'poke', name: 'Poke', description: 'For tests.', sfxId: 'poke' },
    ...{ startupMs: 100, recoveryMs: 200, cooldownMs: 0, reach: 40, arc: 120 },
    ...{ coefficient: 1, maxTargets: 1, knockback: 10, lunge: 0 },
  },
  dash: {
    ...{ id: 'roll', name: 'Roll', description: 'For tests.', sfxId: 'roll' },
    ...{ distance: 60, durationMs: 200, cooldownMs: 1000 },
  },
  skills: [
    {
      ...{ id: 'wave', name: 'Wave', description: 'For tests.', sfxId: 'wave' },
      ...{ startupMs: 200, recoveryMs: 200, cooldownMs: 2000, reach: 80, arc: 180 },
      ...{ coefficient: 10, maxTargets: 8, knockback: 10, lunge: 0 },
    },
    {
      ...{ id: 'guard', name: 'Guard', description: 'For tests.', sfxId: 'guard' },
      ...{ startupMs: 100, recoveryMs: 100, cooldownMs: 1000, reach: 0, arc: 360 },
      ...{ coefficient: 0, maxTargets: 0, knockback: 0, lunge: 0 },
      buff: { durationMs: 2000, damageTaken: 0.5, damageDealt: 1, healing: 0 },
    },
    {
      ...{ id: 'bash', name: 'Bash', description: 'For tests.', sfxId: 'bash' },
      ...{ startupMs: 100, recoveryMs: 100, cooldownMs: 1000, reach: 40, arc: 120 },
      ...{ coefficient: 0.5, maxTargets: 1, knockback: 0, lunge: 0, stunMs: 1500 },
    },
    {
      ...{ id: 'cheer', name: 'Cheer', description: 'For tests.', sfxId: 'cheer' },
      ...{ startupMs: 100, recoveryMs: 100, cooldownMs: 1000, reach: 0, arc: 360 },
      ...{ coefficient: 0, maxTargets: 0, knockback: 0, lunge: 0 },
      buff: { durationMs: 2000, damageTaken: 1, damageDealt: 2, healing: 5 },
    },
    {
      ...{ id: 'nova', name: 'Nova', description: 'For tests.', sfxId: 'nova' },
      ...{ startupMs: 200, recoveryMs: 200, cooldownMs: 2000, reach: 90, arc: 360 },
      ...{ coefficient: 1, maxTargets: 8, knockback: 0, lunge: 0 },
    },
  ],
};

const shootsFar = { reach: 0, arc: 360, knockback: 0, lunge: 0, maxTargets: 1 };
const quick = { startupMs: 100, recoveryMs: 100, cooldownMs: 1000 };
/** Everything that works from far away. */
const archer: ClassDefinition = {
  ...hero,
  ...{ id: 'archer', name: 'Archer', startGear: {} },
  basicAttack: {
    ...{ id: 'arrow', name: 'Arrow', description: 'For tests.', sfxId: 'poke' },
    ...{ ...quick, cooldownMs: 0, ...shootsFar, coefficient: 0.5, light: true },
    shot: { speed: 300, range: 200, radius: 5, count: 1, spread: 0 },
  },
  skills: [
    {
      ...{ id: 'ball', name: 'Ball', description: 'For tests.', sfxId: 'wave' },
      ...{ ...quick, ...shootsFar, coefficient: 1, maxTargets: 8 },
      shot: { speed: 300, range: 200, radius: 5, count: 1, spread: 0, burst: 60 },
    },
    {
      ...{ id: 'trap', name: 'Trap', description: 'For tests.', sfxId: 'wave' },
      ...{ ...quick, ...shootsFar, coefficient: 0.5, maxTargets: 8 },
      slow: { share: 0, durationMs: 2000 },
      field: { range: 0, radius: 40, delayMs: 100, strikes: 1, everyMs: 100, waitsMs: 5000 },
    },
    {
      ...{ id: 'rain', name: 'Rain', description: 'For tests.', sfxId: 'wave' },
      ...{ ...quick, ...shootsFar, coefficient: 0.25, maxTargets: 8 },
      field: { range: 150, radius: 40, delayMs: 100, strikes: 4, everyMs: 200 },
    },
    {
      ...{ id: 'spark', name: 'Spark', description: 'For tests.', sfxId: 'wave' },
      ...{ ...quick, ...shootsFar, reach: 150, arc: 120, coefficient: 1, maxTargets: 3 },
      chain: { jump: 60, keeps: 0.5 },
    },
    {
      ...{ id: 'mend', name: 'Mend', description: 'For tests.', sfxId: 'cheer' },
      ...{ ...quick, ...shootsFar, coefficient: 0, maxTargets: 0 },
      heal: { coefficient: 1, radius: 50 },
    },
  ],
};

export const blob: MonsterDefinition = {
  ...{ id: 'blob', name: 'Blob', radius: 9, stats: { maxHp: 60, power: 60, defense: 0 } },
  ...{ patrolSpeed: 20, chaseSpeed: 60, patrolRadius: 40, aggroRange: 90, leashRange: 200 },
  ...{ alertMs: 300, hitStunMs: 200, respawnMs: 3000 },
  ...{ experience: 30, coins: { min: 2, max: 2 } },
  loot: [{ itemId: 'gel', chance: 1, min: 1, max: 1 }],
  attack: {
    ...{ range: 50, windupMs: 500, strikeMs: 200, recoverMs: 500, impactRadius: 20 },
    ...{ coefficient: 1, kind: 'leap', overrun: 0 },
  },
};

const wear = (id: string, slot: GearDefinition['slot']): GearDefinition => ({
  ...{ id, slot, name: id, description: 'For tests.', hides: [], pressesHair: false },
  earned: false,
});
export const testGear: GearDefinition[] = [
  wear('sword', 'weapon'),
  wear('axe', 'weapon'),
  wear('coat', 'body'),
  wear('cape', 'accessory-1'),
  { ...wear('hat', 'head'), pressesHair: true },
  { ...wear('medal', 'accessory-2'), earned: true },
  { ...wear('robe', 'costume'), hides: ['body', 'accessory-1'] },
];

/** A second map, behind a door in the first. */
const cave: MapDefinition = {
  ...{ ...map, id: 'cave', name: 'Cave', npcs: [], monsterGroups: [] },
  portals: [{ id: 'out', x: 40, y: 40, radius: 10, toMapId: 'test-field', to: { x: 100, y: 128 } }],
};
const quests: QuestDefinition[] = [
  {
    ...{ id: 'hunt', name: 'Hunt', npcId: 'someone' },
    objectives: [{ type: 'defeat', text: 'Blobs', monsterId: 'blob', count: 1 }],
    ...{ offer: ['Hunt?'], reminder: ['Hunt!'], done: ['Thanks'] },
    rewards: { experience: 10, coins: 5, items: [{ itemId: 'tea', count: 2 }], gearIds: ['medal'] },
  },
  {
    ...{ id: 'trip', name: 'Trip', npcId: 'someone', after: 'hunt' },
    objectives: [
      { type: 'visit', text: 'Cave', mapId: 'cave' },
      { type: 'collect', text: 'Gel', itemId: 'gel', count: 2 },
    ],
    ...{ offer: ['Go?'], reminder: ['Go!'], done: ['Thanks'] },
    rewards: { experience: 0, coins: 0, items: [], gearIds: [] },
  },
];

export const testWorld = (change: Partial<MapDefinition> = {}, seed = 1) =>
  createWorld(
    {
      maps: [{ ...map, ...change }, cave],
      props: [{ id: 'pole', solids: [{ x: -4, y: -4, width: 8, height: 8 }] }],
      heroes: [hero, archer],
      monsters: [blob],
      gear: testGear,
      items: [
        { ...{ id: 'gel', name: 'Gel', description: 'For tests.', kind: 'material', stack: 3 } },
        {
          ...{ id: 'tea', name: 'Tea', description: 'For tests.', kind: 'consumable', stack: 5 },
          use: { heal: 30, cooldownMs: 1000, sfxId: 'tea' },
        },
      ],
      quests,
      levels: { toNext: [50, 100], growth: { maxHp: 10, power: 5, defense: 1 } },
    },
    seed,
  );

/** Plays for some seconds and returns everything that happened. */
export function play(world: World, seconds: number, input: Partial<PlayerInput> = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds * STEPS_PER_SECOND); i++) {
    stepWorld(world, { ...NO_INPUT, ...input }, 1 / STEPS_PER_SECOND);
    events.push(...world.events);
  }
  return events;
}
/** One short press. */
export const press = (world: World, input: Partial<PlayerInput>) =>
  play(world, 1 / STEPS_PER_SECOND, input);

export const typesOf = (events: GameEvent[]) => events.map(({ type }) => type);
