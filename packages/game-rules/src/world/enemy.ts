import type { EnemyDefinition, HitboxDefinition } from '@astraria/shared';
import { approach } from '../math';
import { nextRandom, type Random } from '../random';
import { createBody, hasFloorAhead, moveBody, type Body, type Terrain } from './body';
import type { Emit } from './events';
import { directionTo, type Box, type Facing } from './geometry';
import type { IncomingHit } from './player';

/** GAME_DESIGN.md section 8. "stunned" joins when a skill can stun. */
export type EnemyState =
  | 'idle'
  | 'patrol'
  | 'detect'
  | 'chase'
  | 'windup'
  | 'attack'
  | 'recover'
  | 'return'
  | 'hurt'
  | 'defeated';

/** Time to play the defeat animation before the enemy disappears. */
export const DEFEATED_MS = 700;
const FRICTION = 700;
const ACCELERATION = 600;
/** It gives up after the player has been out of reach for this long. */
const LOSE_INTEREST_MS = 1600;

export interface Enemy {
  id: string;
  groupId: string;
  definition: EnemyDefinition;
  hitbox: HitboxDefinition;
  /** Where it lives and patrols. */
  home: Box;
  body: Body;
  facing: Facing;
  hp: number;
  state: EnemyState;
  stateMs: number;
  /** How long to stay idle, or to walk, before choosing again. */
  planMs: number;
  poise: number;
  /** Above zero: it cannot be staggered. */
  steadyMs: number;
  staggerMs: number;
  lostMs: number;
  /** One attack hits once. */
  attackHasHit: boolean;
}

export function createEnemy(options: {
  id: string;
  groupId: string;
  definition: EnemyDefinition;
  hitbox: HitboxDefinition;
  home: Box;
  x: number;
  y: number;
  facing: Facing;
}): Enemy {
  const { x, y, ...rest } = options;
  return {
    ...rest,
    body: createBody(x, y, options.definition.body),
    hp: options.definition.stats.maxHp,
    state: 'idle',
    stateMs: 0,
    planMs: 800,
    poise: options.definition.poise,
    steadyMs: 0,
    staggerMs: 0,
    lostMs: 0,
    attackHasHit: false,
  };
}

function setState(enemy: Enemy, state: EnemyState) {
  enemy.state = state;
  enemy.stateMs = 0;
}

const isHome = (enemy: Enemy) =>
  enemy.body.x >= enemy.home.x && enemy.body.x <= enemy.home.x + enemy.home.width;

/** True when another enemy stands right in front of this one. A group then lines up. */
export function isQueued(enemy: Enemy, others: readonly Enemy[]): boolean {
  const { body, facing } = enemy;
  return others.some((other) => {
    if (other === enemy || other.state === 'defeated') return false;
    const gap = (other.body.x - body.x) * facing;
    const ahead = gap > 0 || (gap === 0 && other.id < enemy.id);
    return ahead && gap < body.width && Math.abs(other.body.y - body.y) < body.height;
  });
}

/**
 * Thinks and moves one step. target is null when there is nobody it may attack.
 * others = every enemy in the world. Returns true while its attack can hit something.
 */
export function stepEnemy(
  enemy: Enemy,
  target: Body | null,
  others: readonly Enemy[],
  terrain: Terrain,
  seconds: number,
  random: Random,
  emit: Emit,
): boolean {
  const stepMs = seconds * 1000;
  enemy.stateMs += stepMs;
  if (enemy.steadyMs > 0) {
    enemy.steadyMs = Math.max(0, enemy.steadyMs - stepMs);
    if (enemy.steadyMs === 0) enemy.poise = enemy.definition.poise;
  }
  const canHit = think(enemy, target, others, terrain, stepMs, seconds, random, emit);
  const hitWall = moveBody(enemy.body, terrain, seconds);
  if (hitWall && enemy.state === 'patrol') turn(enemy);
  return canHit;
}

function turn(enemy: Enemy) {
  enemy.facing = enemy.facing === 1 ? -1 : 1;
}

/** Walks towards facing, but never off an edge. */
function walk(enemy: Enemy, terrain: Terrain, speed: number, seconds: number): boolean {
  const { body, facing } = enemy;
  const safe = !body.grounded || hasFloorAhead(body, terrain, facing * (body.width / 2 + 2));
  body.vx = approach(body.vx, safe ? facing * speed : 0, ACCELERATION * seconds);
  if (!safe) body.vx = 0;
  return safe;
}

function think(
  enemy: Enemy,
  target: Body | null,
  others: readonly Enemy[],
  terrain: Terrain,
  stepMs: number,
  seconds: number,
  random: Random,
  emit: Emit,
): boolean {
  const { definition, body, home } = enemy;
  const { attack } = definition;
  const stop = () => {
    if (body.grounded) body.vx = approach(body.vx, 0, FRICTION * seconds);
  };
  const sees =
    target !== null &&
    Math.abs(target.x - body.x) <= definition.detectRange.x &&
    Math.abs(target.y - body.y) <= definition.detectRange.y;

  switch (enemy.state) {
    case 'idle':
    case 'patrol': {
      if (sees) {
        enemy.facing = directionTo(body.x, target.x);
        setState(enemy, 'detect');
        emit({ type: 'enemy-noticed', enemyId: enemy.id });
        stop();
        return false;
      }
      if (enemy.state === 'idle') stop();
      else {
        if (body.x < home.x) enemy.facing = 1;
        if (body.x > home.x + home.width) enemy.facing = -1;
        if (!walk(enemy, terrain, definition.patrolSpeed, seconds)) turn(enemy);
      }
      if (enemy.stateMs >= enemy.planMs) {
        const nextState = enemy.state === 'idle' ? 'patrol' : 'idle';
        enemy.planMs = 700 + nextRandom(random) * 1600;
        if (nextState === 'patrol' && nextRandom(random) < 0.5) turn(enemy);
        setState(enemy, nextState);
      }
      return false;
    }

    case 'detect':
      stop();
      if (enemy.stateMs >= definition.detectMs) {
        enemy.lostMs = 0;
        setState(enemy, 'chase');
      }
      return false;

    case 'chase': {
      const tooFar =
        body.x < home.x - definition.leashRange ||
        body.x > home.x + home.width + definition.leashRange;
      enemy.lostMs = sees ? 0 : enemy.lostMs + stepMs;
      if (target === null || tooFar || enemy.lostMs >= LOSE_INTEREST_MS) {
        setState(enemy, 'return');
        return false;
      }
      const distance = Math.abs(target.x - body.x);
      if (distance > 6) enemy.facing = directionTo(body.x, target.x);
      if (distance > attack.range * 0.8 && !isQueued(enemy, others)) {
        walk(enemy, terrain, definition.chaseSpeed, seconds);
      } else {
        stop();
      }
      const level = Math.abs(target.y - body.y) <= body.height;
      if (body.grounded && level && distance <= attack.range) setState(enemy, 'windup');
      return false;
    }

    // From here to the end of the attack it does not turn, so the player can get behind it
    case 'windup':
      stop();
      if (enemy.stateMs >= attack.windupMs) {
        enemy.attackHasHit = false;
        setState(enemy, 'attack');
        emit({ type: 'attack-started', actorId: enemy.id, attackId: attack.id });
      }
      return false;

    case 'attack':
      walk(enemy, terrain, attack.lungeSpeed, seconds);
      if (body.vx !== 0) body.vx = enemy.facing * attack.lungeSpeed;
      if (enemy.stateMs >= enemy.hitbox.activeMs) setState(enemy, 'recover');
      return !enemy.attackHasHit;

    case 'recover':
      stop();
      if (enemy.stateMs >= attack.recoverMs) setState(enemy, target ? 'chase' : 'return');
      return false;

    case 'return':
      if (isHome(enemy)) {
        enemy.planMs = 900;
        setState(enemy, 'idle');
        return false;
      }
      enemy.facing = directionTo(body.x, home.x + home.width / 2);
      walk(enemy, terrain, definition.patrolSpeed, seconds);
      // Blocked by an edge or a wall: settle down here
      if (enemy.stateMs > 500 && body.vx === 0) setState(enemy, 'idle');
      return false;

    case 'hurt':
      if (body.grounded) stop();
      if (body.grounded && enemy.stateMs >= enemy.staggerMs) {
        enemy.lostMs = 0;
        setState(enemy, 'chase');
      }
      return false;

    case 'defeated':
      stop();
      return false;
  }
}

/** Applies damage and stagger. Returns true when this hit defeated the enemy. */
export function hurtEnemy(enemy: Enemy, hit: IncomingHit & { poiseDamage: number }): boolean {
  enemy.hp = Math.max(0, enemy.hp - hit.damage);
  const defeated = enemy.hp === 0;
  if (!defeated && enemy.steadyMs > 0) return false; // keeps doing what it was doing
  enemy.poise -= hit.poiseDamage;
  if (enemy.poise <= 0) enemy.steadyMs = hit.staggerMs + enemy.definition.poiseRecoveryMs;

  enemy.facing = hit.direction === 1 ? -1 : 1;
  enemy.staggerMs = hit.staggerMs;
  enemy.body.vx = hit.direction * hit.knockback.x;
  if (hit.knockback.up > 0) {
    enemy.body.vy = -hit.knockback.up;
    enemy.body.grounded = false;
  }
  setState(enemy, defeated ? 'defeated' : 'hurt');
  return defeated;
}
