import type {
  ClassDefinition,
  GearDefinition,
  MapDefinition,
  MonsterDefinition,
  PropDefinition,
  SkillDefinition,
  WornGear,
} from '@aetheria/shared';
import { rollDamage } from '../damage';
import { createRandom, nextRandom, type Random } from '../random';
import { createObstacles, feetOf, isBlocked, moveBody, type Obstacles } from './collision';
import type { GameEvent } from './events';
import { directionTo, distanceBetween, isInArc } from './geometry';
import { createMonster, hurtMonster, stepMonster, type Monster } from './monster';
import { buffShare, createPlayer, stepPlayer, type Player, type PlayerInput } from './player';

export const STEPS_PER_SECOND = 60;
const NPC_RADIUS = 9;

export interface WorldContent {
  map: MapDefinition;
  props: readonly PropDefinition[];
  hero: ClassDefinition;
  monsters: readonly MonsterDefinition[];
  /** Everything that can be worn. */
  gear: readonly GearDefinition[];
  startGear: WornGear;
}

export interface World {
  map: MapDefinition;
  hero: ClassDefinition;
  obstacles: Obstacles;
  gear: readonly GearDefinition[];
  player: Player;
  monsters: Monster[];
  random: Random;
  /** Only what happened in the last step. */
  events: GameEvent[];
}

/** The same content, seed and input always give the same world. */
export function createWorld(content: WorldContent, seed: number): World {
  const { map, props, hero, monsters, gear, startGear } = content;
  const random = createRandom(seed);
  const obstacles = createObstacles(
    map,
    new Map(props.map((prop) => [prop.id, prop])),
    map.npcs.map((npc) => feetOf(npc, NPC_RADIUS)),
  );
  const world: World = {
    map,
    hero,
    obstacles,
    gear,
    player: createPlayer(hero, map.spawn, startGear),
    monsters: [],
    random,
    events: [],
  };
  for (const { monsterId, count, x, y, radius } of map.monsterGroups) {
    const definition = monsters.find(({ id }) => id === monsterId);
    if (!definition) throw new Error(`Unknown monster "${monsterId}" on ${map.id}`);
    for (let i = 0; i < count; i++) {
      // Around the middle, evenly, so they do not begin inside each other
      const angle = ((i + nextRandom(random) * 0.5) / count) * Math.PI * 2;
      let home = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius * 0.7 };
      if (isBlocked(obstacles, home, definition.radius)) home = { x, y };
      const restMs = nextRandom(random) * 1500;
      world.monsters.push(createMonster(world.monsters.length + 1, definition, home, restMs));
    }
  }
  return world;
}

export function stepWorld(world: World, input: PlayerInput, seconds: number) {
  const ms = seconds * 1000;
  world.events = [];
  const strike = stepPlayer(world, input, ms);
  if (strike) hitMonsters(world, strike);
  for (const monster of world.monsters) stepMonster(world, monster, ms);
  keepApart(world);
}

function hitMonsters(world: World, skill: SkillDefinition) {
  const { player, hero } = world;
  const targets = world.monsters
    .filter(
      ({ state, position, definition }) =>
        state !== 'dead' &&
        isInArc(
          player.position,
          player.facing,
          skill.reach,
          skill.arc,
          position,
          definition.radius,
        ),
    )
    .sort(
      (a, b) =>
        distanceBetween(player.position, a.position) - distanceBetween(player.position, b.position),
    )
    .slice(0, skill.maxTargets);
  for (const monster of targets) {
    const { damage, critical } = rollDamage(
      {
        power: hero.stats.power,
        coefficient: skill.coefficient * buffShare(player, 'damageDealt'),
        defense: monster.definition.stats.defense,
        criticalChance: hero.stats.criticalChance,
      },
      world.random,
    );
    world.events.push({
      type: 'monster-hit',
      monsterId: monster.id,
      skillId: skill.id,
      damage,
      critical,
      stunMs: skill.stunMs ?? 0,
      at: { ...monster.position },
    });
    const away = directionTo(player.position, monster.position);
    const way = away.x === 0 && away.y === 0 ? player.facing : away;
    const push = { x: way.x * skill.knockback, y: way.y * skill.knockback };
    hurtMonster(world, monster, damage, push, skill.stunMs);
  }
}

/** Monsters do not stand inside each other. */
function keepApart({ monsters, obstacles }: World) {
  for (const [i, a] of monsters.entries()) {
    if (a.state === 'dead' || a.state === 'leap') continue;
    for (const b of monsters.slice(i + 1)) {
      if (b.state === 'dead' || b.state === 'leap') continue;
      const wanted = a.definition.radius + b.definition.radius;
      const far = distanceBetween(a.position, b.position);
      if (far >= wanted) continue;
      const way = far === 0 ? { x: 1, y: 0 } : directionTo(a.position, b.position);
      const half = Math.min(1, (wanted - far) / 2);
      moveBody(obstacles, a.position, a.definition.radius, -way.x * half, -way.y * half);
      moveBody(obstacles, b.position, b.definition.radius, way.x * half, way.y * half);
    }
  }
}
