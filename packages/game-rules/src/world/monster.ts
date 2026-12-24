import type { MonsterDefinition } from '@aetheria/shared';
import { giveExperience } from '../progress/experience';
import { dropLoot } from '../progress/loot';
import { noteDefeat } from '../progress/quests';
import { rollDamage } from '../damage';
import { nextRandom } from '../random';
import { isBlocked, moveBody } from './collision';
import { directionTo, distanceBetween, groundDistance, type Point } from './geometry';
import { heroStats, hurtPlayer } from './player';
import type { World } from './world';

/** GAME_DESIGN.md section 8: Idle, Patrol, Alert, Chase, Attack, Recover, Return, Dead. */
export type MonsterState =
  | 'idle'
  | 'patrol'
  | 'alert'
  | 'chase'
  /** The warning before the attack. The place that will be hit does not change any more. */
  | 'windup'
  /** It leaps or charges. */
  | 'strike'
  | 'recover'
  | 'stunned'
  | 'return'
  | 'dead';

export interface Monster {
  id: number;
  definition: MonsterDefinition;
  home: Point;
  position: Point;
  facing: Point;
  hp: number;
  state: MonsterState;
  stateMs: number;
  /** Where it walks to, or where it lands. */
  goal: Point;
  /** Where its attack began. */
  strikeFrom: Point;
  /** How long the next rest is. */
  restMs: number;
  /** How long it has been stuck behind something. */
  stuckMs: number;
  /** How long the hit that stopped it still holds. */
  stunMs: number;
  push: Point;
}

/** Pushing after a hit slows down this fast. */
const PUSH_HALF_MS = 60;
const STUCK_MS = 900;
/** A monster that is on its way home goes faster. */
const RETURN_SPEED = 1.4;

export function createMonster(
  id: number,
  definition: MonsterDefinition,
  home: Point,
  restMs: number,
): Monster {
  return {
    id,
    definition,
    home: { ...home },
    position: { ...home },
    facing: { x: 0, y: 1 },
    hp: definition.stats.maxHp,
    state: 'idle',
    stateMs: 0,
    goal: { ...home },
    strikeFrom: { ...home },
    restMs,
    stuckMs: 0,
    stunMs: 0,
    push: { x: 0, y: 0 },
  };
}

function enter(monster: Monster, state: MonsterState) {
  monster.state = state;
  monster.stateMs = 0;
  monster.stuckMs = 0;
}

export function stepMonster(world: World, monster: Monster, ms: number) {
  const { definition, position } = monster;
  const { player } = world;
  monster.stateMs += ms;
  slide(world, monster, ms);
  const target = player.defeatedMs === null ? player.position : null;
  const farFromHome = distanceBetween(monster.home, position) > definition.leashRange;

  switch (monster.state) {
    case 'idle':
      if (notice(world, monster, target)) return;
      if (monster.stateMs >= monster.restMs) {
        monster.goal = randomPlace(world, monster);
        enter(monster, 'patrol');
      }
      return;
    case 'patrol':
      if (notice(world, monster, target)) return;
      walk(world, monster, definition.patrolSpeed, ms);
      if (distanceBetween(position, monster.goal) < 3 || monster.stuckMs > STUCK_MS) rest();
      return;
    case 'alert':
      if (target) look(monster, target);
      if (monster.stateMs >= definition.alertMs) enter(monster, 'chase');
      return;
    case 'chase': {
      if (!target || farFromHome || monster.stuckMs > STUCK_MS) return goHome();
      const far = distanceBetween(position, target);
      if (far > definition.aggroRange * 1.8) return goHome();
      if (far <= definition.attack.range) {
        look(monster, target);
        // A charge does not stop where the target stood
        const { overrun } = definition.attack;
        monster.goal = {
          x: target.x + monster.facing.x * overrun,
          y: target.y + monster.facing.y * overrun,
        };
        enter(monster, 'windup');
        return;
      }
      monster.goal = { ...target };
      walk(world, monster, definition.chaseSpeed, ms);
      return;
    }
    case 'windup':
      if (monster.stateMs < definition.attack.windupMs) return;
      monster.strikeFrom = { ...position };
      enter(monster, 'strike');
      world.events.push({ type: 'monster-struck', monsterId: monster.id, at: { ...position } });
      return;
    case 'strike':
      strike(world, monster, ms);
      return;
    case 'recover':
      if (monster.stateMs >= definition.attack.recoverMs) enter(monster, 'chase');
      return;
    case 'stunned':
      if (monster.stateMs >= monster.stunMs) enter(monster, 'chase');
      return;
    case 'return':
      walk(world, monster, definition.chaseSpeed * RETURN_SPEED, ms);
      if (monster.stuckMs > STUCK_MS) {
        // Better at home at once than behind a wall for ever
        monster.position = { ...monster.home };
        world.events.push({
          type: 'monster-returned',
          monsterId: monster.id,
          at: { ...monster.home },
        });
      }
      if (distanceBetween(monster.position, monster.home) < 4) {
        monster.hp = definition.stats.maxHp;
        rest();
      }
      return;
    case 'dead':
      if (monster.stateMs < definition.respawnMs) return;
      Object.assign(monster, createMonster(monster.id, definition, monster.home, 1200));
      world.events.push({
        type: 'monster-returned',
        monsterId: monster.id,
        at: { ...monster.home },
      });
      return;
  }

  function rest() {
    enter(monster, 'idle');
    monster.restMs = 700 + nextRandom(world.random) * 1800;
  }
  function goHome() {
    monster.goal = { ...monster.home };
    enter(monster, 'return');
  }
}

function notice(world: World, monster: Monster, target: Point | null): boolean {
  const { position, definition } = monster;
  if (!target || distanceBetween(position, target) > definition.aggroRange) return false;
  // Someone who can never be reached does not count
  if (distanceBetween(monster.home, target) > definition.leashRange) return false;
  look(monster, target);
  enter(monster, 'alert');
  world.events.push({ type: 'monster-alerted', monsterId: monster.id, at: { ...position } });
  return true;
}

function look(monster: Monster, target: Point) {
  const way = directionTo(monster.position, target);
  if (way.x !== 0 || way.y !== 0) monster.facing = way;
}

/** Turns away a little when something is in the way, so corners do not stop it. */
const TURNS = [0, 0.7, -0.7, 1.3, -1.3];

function walk(world: World, monster: Monster, speed: number, ms: number) {
  const { position, definition, goal } = monster;
  const left = distanceBetween(position, goal);
  if (left < 0.5) return;
  const way = Math.min(left, (speed * ms) / 1000);
  const { x, y } = directionTo(position, goal);
  for (const turn of TURNS) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const next = { x: x * cos - y * sin, y: x * sin + y * cos };
    const ahead = { x: position.x + next.x * way, y: position.y + next.y * way };
    if (isBlocked(world.obstacles, ahead, definition.radius)) continue;
    Object.assign(position, ahead);
    monster.facing = next;
    if (turn === 0) monster.stuckMs = Math.max(0, monster.stuckMs - ms);
    else monster.stuckMs += ms * 0.5;
    return;
  }
  monster.stuckMs += ms;
}

/** The warning on the ground is what counts, also when something stopped the monster. */
function strike(world: World, monster: Monster, ms: number) {
  const { definition, strikeFrom, goal, position } = monster;
  const { kind, strikeMs, impactRadius } = definition.attack;
  const share = Math.min(1, monster.stateMs / strikeMs);
  const from = Math.max(0, share - ms / strikeMs);
  const way = { x: goal.x - strikeFrom.x, y: goal.y - strikeFrom.y };
  const step = share - from;
  moveBody(world.obstacles, position, definition.radius, way.x * step, way.y * step);
  const reach = impactRadius + world.hero.radius * 0.5;
  const near = (place: Point) => groundDistance(place, world.player.position) <= reach;
  // A charge hits everything on its way, a leap only where it lands
  if (kind === 'charge' && near(position)) hit(world, monster);
  if (share < 1) return;
  world.events.push({ type: 'monster-landed', monsterId: monster.id, at: { ...position } });
  if (kind === 'leap' && near(goal)) hit(world, monster);
  enter(monster, 'recover');
}

function hit(world: World, { definition }: Monster) {
  const { damage } = rollDamage(
    {
      power: definition.stats.power,
      coefficient: definition.attack.coefficient,
      defense: heroStats(world).defense,
      criticalChance: 0,
    },
    world.random,
  );
  hurtPlayer(world, damage);
}

/** A hit by the player. The world has already decided how much damage it does. */
export function hurtMonster(
  world: World,
  monster: Monster,
  damage: number,
  push: Point,
  stunMs = 0,
) {
  monster.hp = Math.max(0, monster.hp - damage);
  monster.push = push;
  look(monster, world.player.position);
  if (monster.hp === 0) {
    enter(monster, 'dead');
    world.events.push({
      type: 'monster-defeated',
      monsterId: monster.id,
      at: { ...monster.position },
    });
    dropLoot(world, monster.definition, monster.position);
    noteDefeat(world, monster.definition.id);
    giveExperience(world, monster.definition.experience);
  } else if (monster.state !== 'strike') {
    // A small hit does not wake up who is stunned for longer
    const left = monster.state === 'stunned' ? monster.stunMs - monster.stateMs : 0;
    monster.stunMs = Math.max(left, stunMs, monster.definition.hitStunMs);
    enter(monster, 'stunned');
  }
}

function slide(world: World, monster: Monster, ms: number) {
  const { push } = monster;
  if (push.x === 0 && push.y === 0) return;
  const share = 1 - 2 ** (-ms / PUSH_HALF_MS);
  const [dx, dy] = [push.x * share, push.y * share];
  moveBody(world.obstacles, monster.position, monster.definition.radius, dx, dy);
  push.x -= dx;
  push.y -= dy;
  if (Math.hypot(push.x, push.y) < 0.3) monster.push = { x: 0, y: 0 };
}

/** Somewhere near its home where it can stand. */
function randomPlace(world: World, { home, definition }: Monster): Point {
  for (let i = 0; i < 6; i++) {
    const angle = nextRandom(world.random) * Math.PI * 2;
    const far = Math.sqrt(nextRandom(world.random)) * definition.patrolRadius;
    const place = { x: home.x + Math.cos(angle) * far, y: home.y + Math.sin(angle) * far };
    if (!isBlocked(world.obstacles, place, definition.radius)) return place;
  }
  return { ...home };
}
