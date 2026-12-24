import type {
  ClassDefinition,
  EnemyDefinition,
  HitboxDefinition,
  ItemDefinition,
  MapDefinition,
  SkillDefinition,
} from '@astraria/shared';
import { rollDamage } from '../damage';
import { enemyStatsAt, statsAt } from '../progress/level';
import { createRandom, nextRandom, type Random } from '../random';
import { specFromComboHit, specFromSkill, type Strike } from './attack';
import { bodyBox } from './body';
import { createEnemy, DEFEATED_MS, hurtEnemy, stepEnemy, type Enemy } from './enemy';
import type { Emit, GameEvent } from './events';
import { directionTo, overlaps, placeBox, type Box, type Facing } from './geometry';
import { moveProjectile, projectileBox, type Projectile } from './projectile';
import {
  canBeHit,
  canRespawn,
  createPlayer,
  drinkPotion,
  healPlayer,
  hurtPlayer,
  PLAYER_ID,
  RESPAWN_INVULNERABLE_MS,
  stepPlayer,
  updateCombo,
  type Player,
  type PlayerInput,
  type PlayerKit,
} from './player';

/** Enemies do not appear closer to the player than this. */
const SPAWN_DISTANCE = 120;

export interface WorldContent {
  map: MapDefinition;
  playerClass: ClassDefinition;
  skills: readonly SkillDefinition[];
  hitboxes: readonly HitboxDefinition[];
  enemies: readonly EnemyDefinition[];
  /** Potions that the player may drink. */
  items: readonly ItemDefinition[];
}

/** What a saved character brings along. */
export interface HeroState {
  level: number;
  /** Where the player begins and comes back after a defeat. */
  spawnId: string;
  /** Skills of the class that still have to be unlocked. */
  lockedSkillIds: readonly string[];
  /** The enemy that a quest asks for. Groups that only come on demand appear for it. */
  wantedEnemyId: string | null;
}

type MapGroup = MapDefinition['enemySpawnGroups'][number];

interface SpawnGroup {
  place: MapGroup;
  definition: EnemyDefinition;
  hitbox: HitboxDefinition;
  /** False for a group on demand that no quest asks for. */
  wanted: boolean;
  /** One waiting time for each enemy that still has to come back. */
  waitingMs: number[];
  spawned: number;
}

/**
 * The whole state of one play area. It knows nothing about pictures, sound, React or the network,
 * so the browser runs it for offline play and the server can run the same rules in Phase 4.
 */
export interface World {
  readonly map: MapDefinition;
  readonly items: readonly ItemDefinition[];
  readonly playerClass: ClassDefinition;
  kit: PlayerKit;
  spawnId: string | null;
  readonly random: Random;
  readonly groups: SpawnGroup[];
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  tick: number;
  nextEventId: number;
  nextProjectileId: number;
}

function find<T extends { id: string }>(list: readonly T[], id: string, kind: string): T {
  const item = list.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown ${kind} "${id}"`);
  return item;
}

export function createWorld(content: WorldContent, seed = 1, hero?: HeroState): World {
  const { map, playerClass, hitboxes, items } = content;
  const kit: PlayerKit = {
    definition: { ...playerClass, stats: statsAt(playerClass, hero?.level ?? 1) },
    combo: playerClass.combo.map((hit) => specFromComboHit(hit, hitboxes)),
    skills: playerClass.skillIds.map((id) => {
      const definition = find(content.skills, id, 'skill');
      const locked = hero?.lockedSkillIds.includes(id) ?? false;
      return { definition, spec: specFromSkill(definition, hitboxes), locked };
    }),
  };
  const spawnId = hero?.spawnId ?? null;
  const world: World = {
    map,
    items,
    playerClass,
    kit,
    spawnId,
    random: createRandom(seed),
    groups: map.enemySpawnGroups.map((place) => {
      const base = find(content.enemies, place.enemyId, 'enemy');
      const { xp, ...stats } = enemyStatsAt(base, place.level);
      const definition = { ...base, stats, xp };
      return {
        place,
        definition,
        hitbox: find(hitboxes, definition.attack.hitboxId, 'hitbox'),
        wanted: !place.onDemand || place.enemyId === hero?.wantedEnemyId,
        waitingMs: [],
        spawned: 0,
      };
    }),
    player: createPlayer(kit, spawnPoint(map, spawnId)),
    enemies: [],
    projectiles: [],
    tick: 0,
    nextEventId: 1,
    nextProjectileId: 1,
  };
  for (const group of world.groups) {
    if (!group.wanted) continue;
    for (let i = 0; i < group.place.maxAlive; i++) {
      const x = group.place.x + (group.place.width * (i + 0.5)) / group.place.maxAlive;
      world.enemies.push(spawnEnemy(world, group, x));
    }
  }
  return world;
}

/** The player became stronger. A new level also fills HP and MP. */
export function setLevel(world: World, level: number) {
  const { kit, playerClass, player } = world;
  const stats = statsAt(playerClass, level);
  world.kit = { ...kit, definition: { ...playerClass, stats } };
  if (player.state === 'defeated') return;
  player.hp = stats.maxHp;
  player.mp = stats.maxMp;
}

export function unlockSkill(world: World, skillId: string) {
  const skills = world.kit.skills.map((skill) =>
    skill.definition.id === skillId ? { ...skill, locked: false } : skill,
  );
  world.kit = { ...world.kit, skills };
}

/** Lets the enemy of a quest appear, and does not bring it back when nobody asks for it any more. */
export function setWantedEnemy(world: World, enemyId: string | null) {
  for (const group of world.groups) {
    if (!group.place.onDemand) continue;
    const alive = world.enemies.filter(({ groupId }) => groupId === group.place.id).length;
    group.wanted = group.place.enemyId === enemyId;
    const missing = group.wanted ? group.place.maxAlive - alive : 0;
    group.waitingMs = Array.from({ length: missing }, (_, i) => group.waitingMs[i] ?? 0);
  }
}

function spawnPoint(map: MapDefinition, spawnId: string | null): { x: number; y: number } {
  const spawn = map.spawnPoints.find(({ id }) => id === spawnId) ?? map.spawnPoints[0];
  if (!spawn) throw new Error(`Map "${map.mapId}" has no spawn point`);
  return spawn;
}

/** The bottom of a spawn group's area is the ground it stands on. */
function spawnEnemy(world: World, group: SpawnGroup, x: number): Enemy {
  group.spawned++;
  return createEnemy({
    id: `${group.place.id}-${group.spawned}`,
    groupId: group.place.id,
    definition: group.definition,
    hitbox: group.hitbox,
    home: group.place,
    x,
    y: group.place.y + group.place.height,
    facing: nextRandom(world.random) < 0.5 ? -1 : 1,
  });
}

/** Runs the world for one step and returns what happened. */
export function stepWorld(world: World, input: PlayerInput, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  const emit: Emit = (event) => {
    events.push({ ...event, eventId: world.nextEventId++, tick: world.tick });
  };
  world.tick++;

  if (input.respawn && canRespawn(world.player)) {
    world.player = createPlayer(world.kit, spawnPoint(world.map, world.spawnId));
    world.player.invulnerableMs = RESPAWN_INVULNERABLE_MS;
    emit({ type: 'player-respawned' });
  }
  const { player } = world;
  const potion = world.items.find(({ id }) => id === input.useItemId);
  if (potion) drinkPotion(player, world.kit, potion, emit);
  for (const strike of stepPlayer(player, world.kit, world.map, input, seconds, emit)) {
    playerStrikes(world, strike, emit);
  }
  updateCombo(player);
  updateProjectiles(world, seconds, emit);

  const target = canBeTargeted(world) ? player.body : null;
  for (const enemy of world.enemies) {
    if (stepEnemy(enemy, target, world.enemies, world.map, seconds, world.random, emit)) {
      enemyHits(world, enemy, emit);
    }
  }
  if (player.state !== 'defeated' && player.body.y > world.map.height + 40) {
    player.hp = 0;
    player.state = 'defeated';
    player.stateMs = 0;
    player.attack = null;
    emit({ type: 'player-defeated' });
  }

  removeDefeated(world);
  respawnEnemies(world, seconds * 1000, emit);
  return events;
}

function canBeTargeted({ player, map }: World): boolean {
  const { x, y } = player.body;
  const inside = (zone: Box) =>
    x >= zone.x && x <= zone.x + zone.width && y >= zone.y && y <= zone.y + zone.height;
  return player.state !== 'defeated' && !map.safeZones.some(inside);
}

function middleOf(a: Box, b: Box): { x: number; y: number } {
  const middle = (startA: number, sizeA: number, startB: number, sizeB: number) =>
    (Math.max(startA, startB) + Math.min(startA + sizeA, startB + sizeB)) / 2;
  return { x: middle(a.x, a.width, b.x, b.width), y: middle(a.y, a.height, b.y, b.height) };
}

function playerStrikes(world: World, strike: Strike, emit: Emit) {
  const { player } = world;
  // The attack may have ended in this very step. Then there is nothing left to do.
  const attack = player.attack;
  if (!attack) return;
  const { spec } = attack;
  if (attack.strikeIndex !== strike.index) {
    attack.strikeIndex = strike.index;
    attack.hitIds = [];
  }
  if (strike.index >= attack.startedStrikes) {
    attack.startedStrikes = strike.index + 1;
    beginStrike(world, strike, emit);
  }
  if (strike.hitbox.flight) return; // the projectile hits, not the hand that sent it
  hitEnemies(
    world,
    {
      strike,
      attackId: spec.id,
      maxTargets: spec.maxTargets,
      hitIds: attack.hitIds,
      area: placeBox(strike.hitbox, player.body, player.facing),
      facing: player.facing,
      fromX: player.body.x,
    },
    emit,
  );
}

/** What happens once, at the first moment of a strike. */
function beginStrike(world: World, strike: Strike, emit: Emit) {
  const { player, kit } = world;
  const spec = player.attack?.spec;
  if (!spec) return;
  if (strike.hitbox.flight) {
    world.projectiles.push({
      id: `projectile-${world.nextProjectileId++}`,
      attackId: spec.id,
      vfxId: spec.vfxId,
      maxTargets: spec.maxTargets,
      strike,
      facing: player.facing,
      x: player.body.x,
      y: player.body.y,
      previousX: player.body.x,
      ageMs: 0,
      hitIds: [],
    });
  }
  if (spec.healShare > 0 && strike.index === spec.strikes.length - 1) {
    const amount = healPlayer(player, kit.definition.stats.maxHp, spec.healShare);
    const { x, y } = player.body;
    if (amount > 0) emit({ type: 'healed', actorId: player.id, resource: 'hp', amount, x, y });
  }
}

function updateProjectiles(world: World, seconds: number, emit: Emit) {
  world.projectiles = world.projectiles.filter((projectile) => {
    const { strike, attackId, maxTargets, hitIds, facing, previousX } = projectile;
    const flies = moveProjectile(projectile, world.map, seconds);
    // The whole way of this step, so a fast arrow cannot jump over a thin enemy
    const area = projectileBox(projectile);
    hitEnemies(
      world,
      { strike, attackId, maxTargets, hitIds, area, facing, fromX: previousX },
      emit,
    );
    return flies && hitIds.length < maxTargets;
  });
}

interface Blow {
  strike: Strike;
  attackId: string;
  maxTargets: number;
  /** Everyone already hit. Grows. */
  hitIds: string[];
  area: Box;
  facing: Facing;
  /** Where the attack comes from. The nearest enemies are hit first. */
  fromX: number;
}

function hitEnemies(world: World, blow: Blow, emit: Emit) {
  const { strike, attackId, maxTargets, hitIds, area, facing, fromX } = blow;
  // A combo pushes everyone one way. A strike to both sides pushes away from the player.
  const bothSides = -strike.hitbox.x > strike.hitbox.width / 4;
  const isBehind = (enemy: Enemy) => bothSides && (enemy.body.x - fromX) * facing < 0;
  const near = (enemy: Enemy) => Math.abs(enemy.body.x - fromX);
  const targets = world.enemies
    .filter((enemy) => enemy.state !== 'defeated' && !hitIds.includes(enemy.id))
    .filter((enemy) => overlaps(area, bodyBox(enemy.body)))
    .sort((a, b) => near(a) - near(b))
    .slice(0, Math.max(0, maxTargets - hitIds.length));

  for (const enemy of targets) {
    hitIds.push(enemy.id);
    const { stats } = world.kit.definition;
    const { damage, critical } = rollDamage(
      {
        attack: stats.attack,
        coefficient: strike.damageCoefficient,
        defense: enemy.definition.stats.defense,
        criticalChance: stats.criticalChance,
      },
      world.random,
    );
    const { staggerMs, poiseDamage, knockback } = strike.hitbox;
    const point = middleOf(area, bodyBox(enemy.body));
    emit({
      type: 'hit',
      attackerId: PLAYER_ID,
      targetId: enemy.id,
      attackId,
      strike: strike.index,
      damage,
      critical,
      ...point,
    });
    const defeated = hurtEnemy(enemy, {
      damage,
      direction: isBehind(enemy) ? (facing === 1 ? -1 : 1) : facing,
      staggerMs,
      poiseDamage,
      knockback,
    });
    if (defeated) {
      const { x, y } = enemy.body;
      emit({ type: 'enemy-defeated', enemyId: enemy.id, groupId: enemy.groupId, x, y });
    }
  }
}

function enemyHits(world: World, enemy: Enemy, emit: Emit) {
  const { player, kit } = world;
  if (!canBeHit(player)) return;
  const area = placeBox(enemy.hitbox, enemy.body, enemy.facing);
  const target = bodyBox(player.body);
  if (!overlaps(area, target)) return;
  enemy.attackHasHit = true;
  const { damage, critical } = rollDamage(
    {
      attack: enemy.definition.stats.attack,
      coefficient: enemy.definition.attack.damageCoefficient,
      defense: kit.definition.stats.defense,
      criticalChance: 0,
    },
    world.random,
  );
  emit({
    type: 'hit',
    attackerId: enemy.id,
    targetId: PLAYER_ID,
    attackId: enemy.definition.attack.id,
    strike: 0,
    damage,
    critical,
    ...middleOf(area, target),
  });
  const { staggerMs, knockback } = enemy.hitbox;
  const direction = directionTo(enemy.body.x, player.body.x);
  hurtPlayer(player, { damage, direction, staggerMs, knockback }, emit);
}

function removeDefeated(world: World) {
  const gone = (enemy: Enemy) =>
    (enemy.state === 'defeated' && enemy.stateMs >= DEFEATED_MS) ||
    enemy.body.y > world.map.height + 40;
  for (const enemy of world.enemies.filter(gone)) {
    const group = world.groups.find(({ place }) => place.id === enemy.groupId);
    if (group?.wanted) group.waitingMs.push(group.place.respawnMs);
  }
  world.enemies = world.enemies.filter((enemy) => !gone(enemy));
}

function respawnEnemies(world: World, stepMs: number, emit: Emit) {
  for (const group of world.groups) {
    group.waitingMs = group.waitingMs.map((ms) => ms - stepMs);
    if (!group.waitingMs.some((ms) => ms <= 0)) continue;
    const x = group.place.x + nextRandom(world.random) * group.place.width;
    // Too close: try another place in the next step
    if (Math.abs(x - world.player.body.x) < SPAWN_DISTANCE) continue;
    group.waitingMs.splice(
      group.waitingMs.findIndex((ms) => ms <= 0),
      1,
    );
    const enemy = spawnEnemy(world, group, x);
    world.enemies.push(enemy);
    emit({ type: 'enemy-spawned', enemyId: enemy.id });
  }
}
