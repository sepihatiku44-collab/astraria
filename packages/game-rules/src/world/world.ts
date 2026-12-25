import type {
  ClassDefinition,
  GearDefinition,
  GradeTable,
  ItemDefinition,
  LevelCurve,
  MapDefinition,
  MonsterDefinition,
  PropDefinition,
  QuestDefinition,
} from '@aetheria/shared';
import { stepDrops, type Drop } from '../progress/loot';
import { noteVisit, watchQuests } from '../progress/quests';
import { createRandom, nextRandom, type Random } from '../random';
import { stepAttacks, strike, type Field, type Shot } from './attacks';
import { createObstacles, feetOf, isBlocked, moveBody, type Obstacles } from './collision';
import type { GameEvent } from './events';
import { stepHelpers, type Helper } from './helper';
import { directionTo, distanceBetween, type Point } from './geometry';
import { createMonster, stepMonster, type Monster } from './monster';
import { portalAt, stepPortals } from './portals';
import { createPlayer, stepPlayer, type Identity, type Player, type PlayerInput } from './player';

export const STEPS_PER_SECOND = 60;
const NPC_RADIUS = 9;

export interface WorldContent {
  /** The hero starts on the first one. */
  maps: readonly MapDefinition[];
  props: readonly PropDefinition[];
  /** What somebody can be. A new game begins with the first. */
  heroes: readonly ClassDefinition[];
  monsters: readonly MonsterDefinition[];
  /** Everything that can be worn. */
  gear: readonly GearDefinition[];
  grades: GradeTable;
  items: readonly ItemDefinition[];
  quests: readonly QuestDefinition[];
  levels: LevelCurve;
}

/** One map and everyone on it. A server runs many of them side by side. */
export interface Zone {
  content: WorldContent;
  map: MapDefinition;
  obstacles: Obstacles;
  gear: readonly GearDefinition[];
  players: Player[];
  monsters: Monster[];
  /** What flies, and what goes on at a place. */
  shots: Shot[];
  fields: Field[];
  /** Who fights for the players. */
  helpers: Helper[];
  lastHelperId: number;
  drops: Drop[];
  lastDropId: number;
  random: Random;
  /** Only what happened in the last step. */
  events: GameEvent[];
}

/** The game of one player: the zone where they are. The other maps wait, nothing happens there. */
export interface World extends Zone {
  player: Player;
}

/** The same content, seed and input always give the same zone. */
export function createZone(content: WorldContent, mapId: string, seed: number): Zone {
  return { ...openMap(content, mapId, createRandom(seed)), players: [], events: [] };
}

function openMap(content: WorldContent, mapId: string, random: Random) {
  const map = content.maps.find(({ id }) => id === mapId);
  if (!map) throw new Error(`Unknown map "${mapId}"`);
  const obstacles = createObstacles(
    map,
    new Map(content.props.map((prop) => [prop.id, prop])),
    map.npcs.map((npc) => feetOf(npc, NPC_RADIUS)),
  );
  const monsters: Monster[] = [];
  for (const { monsterId, count, x, y, radius } of map.monsterGroups) {
    const definition = content.monsters.find(({ id }) => id === monsterId);
    if (!definition) throw new Error(`Unknown monster "${monsterId}" on ${map.id}`);
    for (let i = 0; i < count; i++) {
      // Around the middle, evenly, so they do not begin inside each other
      const angle = ((i + nextRandom(random) * 0.5) / count) * Math.PI * 2;
      let home = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius * 0.7 };
      if (isBlocked(obstacles, home, definition.radius)) home = { x, y };
      const restMs = nextRandom(random) * 1500;
      monsters.push(createMonster(monsters.length + 1, definition, home, restMs));
    }
  }
  return {
    ...{ content, map, gear: content.gear, obstacles, random, monsters },
    ...{ shots: [], fields: [], drops: [], lastDropId: 0 },
    ...{ helpers: [], lastHelperId: 0 },
  };
}

const firstMap = ({ maps }: WorldContent) => {
  const [map] = maps;
  if (!map) throw new Error('There is no map');
  return map;
};

/** What somebody is. Old content must not stop anyone, so an unknown one is the first. */
export function heroOf({ heroes }: WorldContent, classId: string): ClassDefinition {
  const hero = heroes.find(({ id }) => id === classId) ?? heroes[0];
  if (!hero) throw new Error('There are no heroes');
  return hero;
}

/** Somebody who has just begun, at the start of the first map. */
export const newPlayer = (content: WorldContent, identity: Identity) => {
  const hero = heroOf(content, identity.classId);
  return createPlayer(identity, hero, firstMap(content).spawn, hero.startGear);
};

/** A game for one player, without a server. */
export function createWorld(content: WorldContent, seed: number, identity?: Identity): World {
  const { id: classId, name, look } = heroOf(content, '');
  const player = newPlayer(content, identity ?? { id: 'me', name, look, classId });
  return { ...createZone(content, firstMap(content).id, seed), players: [player], player };
}

/** Puts the one player on a map. Its monsters are new, and what lay on the old one is gone. */
export function enterMap(world: World, mapId: string, at: Point) {
  Object.assign(world, openMap(world.content, mapId, world.random));
  placePlayer(world.player, at);
}

/** Ends whatever they were doing: they stand somewhere else now. */
function placePlayer(player: Player, at: Point) {
  player.position = { ...at };
  player.travel = null;
  player.attack = null;
  player.waiting = null;
  player.dash = null;
}

/** Somebody who came through a portal is now on this map. */
export function arrive(zone: Zone, player: Player, at: Point) {
  placePlayer(player, at);
  // Whoever comes out in the middle of the way back does not go back at once
  player.atPortal = portalAt(zone.map, at)?.id ?? null;
  noteVisit(zone, player);
  zone.events.push({ type: 'map-entered', playerId: player.id, mapId: zone.map.id });
}

/** One step for one player: how they move, and what their attack hits. */
export function stepHero(zone: Zone, player: Player, input: PlayerInput, seconds: number) {
  const done = stepPlayer(zone, player, input, seconds * 1000);
  if (done) strike(zone, player, done);
}

/** One step for everything else. The players have made theirs before. */
export function stepZone(zone: Zone, seconds: number) {
  const ms = seconds * 1000;
  stepAttacks(zone, ms, true);
  stepHelpers(zone, ms);
  for (const monster of zone.monsters) stepMonster(zone, monster, ms);
  keepApart(zone);
  stepDrops(zone, ms);
  for (const player of zone.players) {
    stepPortals(zone, player);
    watchQuests(zone, player);
  }
}

export function stepWorld(world: World, input: PlayerInput, seconds: number) {
  const { player } = world;
  world.events = [];
  stepHero(world, player, input, seconds);
  stepZone(world, seconds);
  if (!player.travel) return;
  const { mapId, to } = player.travel;
  enterMap(world, mapId, to);
  arrive(world, player, to);
}

/** Monsters do not stand inside each other. */
function keepApart({ monsters, obstacles }: Zone) {
  for (const [i, a] of monsters.entries()) {
    if (a.state === 'dead' || a.state === 'strike') continue;
    for (const b of monsters.slice(i + 1)) {
      if (b.state === 'dead' || b.state === 'strike') continue;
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
