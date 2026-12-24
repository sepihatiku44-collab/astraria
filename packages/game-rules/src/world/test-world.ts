import type {
  ClassDefinition,
  GearDefinition,
  MapDefinition,
  MonsterDefinition,
} from '@aetheria/shared';
import type { GameEvent } from './events';
import { NO_INPUT, type PlayerInput } from './player';
import { createWorld, stepWorld, STEPS_PER_SECOND, type World } from './world';

/** A small world with round numbers, so tuning the real content breaks no test of the rules. */
const map: MapDefinition = {
  id: 'test-field',
  version: 1,
  name: 'Test field',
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
  monsterGroups: [{ id: 'one', monsterId: 'blob', x: 450, y: 128, count: 1, radius: 1 }],
};

const hero: ClassDefinition = {
  id: 'hero',
  name: 'Hero',
  summary: 'For tests.',
  look: { face: 'face', hair: 'hair' },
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

export const blob: MonsterDefinition = {
  ...{ id: 'blob', name: 'Blob', radius: 9, stats: { maxHp: 60, power: 60, defense: 0 } },
  ...{ patrolSpeed: 20, chaseSpeed: 60, patrolRadius: 40, aggroRange: 90, leashRange: 200 },
  ...{ alertMs: 300, hitStunMs: 200, respawnMs: 3000 },
  attack: {
    ...{ range: 50, windupMs: 500, leapMs: 200, recoverMs: 500, impactRadius: 20 },
    coefficient: 1,
  },
};

const wear = (id: string, slot: GearDefinition['slot']): GearDefinition => ({
  ...{ id, slot, name: id, description: 'For tests.', hides: [], pressesHair: false },
});
export const testGear: GearDefinition[] = [
  wear('sword', 'weapon'),
  wear('axe', 'weapon'),
  wear('coat', 'body'),
  wear('cape', 'accessory-1'),
  { ...wear('hat', 'head'), pressesHair: true },
  { ...wear('robe', 'costume'), hides: ['body', 'accessory-1'] },
];

export const testWorld = (change: Partial<MapDefinition> = {}, seed = 1) =>
  createWorld(
    {
      map: { ...map, ...change },
      props: [{ id: 'pole', solids: [{ x: -4, y: -4, width: 8, height: 8 }] }],
      hero,
      monsters: [blob],
      gear: testGear,
      startGear: { weapon: 'sword', body: 'coat' },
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
