import type { MonsterDefinition, SkillDefinition } from '@aetheria/shared';
import { giveExperience } from '../progress/experience';
import { dropLoot } from '../progress/loot';
import { noteDefeat } from '../progress/quests';
import { rollDamage } from '../damage';
import { nextRandom } from '../random';
import { isBlocked, moveBody } from './collision';
import { directionTo, distanceBetween, groundDistance, type Point } from './geometry';
import { heroStats, hurtPlayer, isHidden, type Player } from './player';
import type { Zone } from './world';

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
  /** It walks slowly, or not at all. */
  slow: { share: number; leftMs: number } | null;
  /** Its guard is open: hits are so much stronger. */
  broken: { share: number; leftMs: number } | null;
  /** Whom it is after. */
  targetId: string | null;
  /** How much damage each player has done since it was last whole. */
  harm: Record<string, number>;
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
    ...{ slow: null, broken: null, targetId: null, harm: {} },
  };
}

function enter(monster: Monster, state: MonsterState) {
  monster.state = state;
  monster.stateMs = 0;
  monster.stuckMs = 0;
}

export function stepMonster(zone: Zone, monster: Monster, ms: number) {
  const { definition, position } = monster;
  monster.stateMs += ms;
  slide(zone, monster, ms);
  if (monster.slow && (monster.slow.leftMs -= ms) <= 0) monster.slow = null;
  if (monster.broken && (monster.broken.leftMs -= ms) <= 0) monster.broken = null;
  // While others fight it, one who hides or falls does not send it home
  if (monster.state === 'chase' && !targetOf(zone, monster))
    monster.targetId = nextTarget(zone, monster);
  const target = targetOf(zone, monster)?.position ?? null;
  const farFromHome = distanceBetween(monster.home, position) > definition.leashRange;

  switch (monster.state) {
    case 'idle':
      if (notice(zone, monster)) return;
      if (monster.stateMs >= monster.restMs) {
        monster.goal = randomPlace(zone, monster);
        enter(monster, 'patrol');
      }
      return;
    case 'patrol':
      if (notice(zone, monster)) return;
      walk(zone, monster, definition.patrolSpeed, ms);
      if (distanceBetween(position, monster.goal) < 3 || monster.stuckMs > STUCK_MS) rest();
      return;
    case 'alert':
      if (target) look(monster, target);
      if (monster.stateMs >= definition.alertMs) enter(monster, 'chase');
      return;
    case 'chase': {
      if (!target || farFromHome || monster.stuckMs > STUCK_MS) return goHome();
      const far = distanceBetween(position, target);
      // Whoever hurts it from far away is followed until it is too far from home
      if (far > definition.aggroRange * 1.8 && harmBy(monster, monster.targetId) === 0)
        return goHome();
      if (monster.slow?.share === 0) return look(monster, target);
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
      walk(zone, monster, definition.chaseSpeed, ms);
      return;
    }
    case 'windup':
      if (monster.stateMs < definition.attack.windupMs) return;
      monster.strikeFrom = { ...position };
      enter(monster, 'strike');
      zone.events.push({ type: 'monster-struck', monsterId: monster.id, at: { ...position } });
      return;
    case 'strike':
      strike(zone, monster, ms);
      return;
    case 'recover':
      if (monster.stateMs >= definition.attack.recoverMs) enter(monster, 'chase');
      return;
    case 'stunned':
      if (monster.stateMs >= monster.stunMs) enter(monster, 'chase');
      return;
    case 'return':
      walk(zone, monster, definition.chaseSpeed * RETURN_SPEED, ms);
      if (monster.stuckMs > STUCK_MS) {
        // Better at home at once than behind a wall for ever
        monster.position = { ...monster.home };
        zone.events.push({
          type: 'monster-returned',
          monsterId: monster.id,
          at: { ...monster.home },
        });
      }
      if (distanceBetween(monster.position, monster.home) < 4) {
        monster.hp = definition.stats.maxHp;
        monster.harm = {};
        monster.slow = null;
        monster.broken = null;
        rest();
      }
      return;
    case 'dead':
      if (monster.stateMs < definition.respawnMs) return;
      Object.assign(monster, createMonster(monster.id, definition, monster.home, 1200));
      zone.events.push({
        type: 'monster-returned',
        monsterId: monster.id,
        at: { ...monster.home },
      });
      return;
  }

  function rest() {
    enter(monster, 'idle');
    monster.restMs = 700 + nextRandom(zone.random) * 1800;
  }
  function goHome() {
    monster.goal = { ...monster.home };
    monster.targetId = null;
    enter(monster, 'return');
  }
}

const canSee = (player: Player) => player.defeatedMs === null && !isHidden(player);
const targetOf = ({ players }: Zone, { targetId }: Monster) =>
  players.find((player) => player.id === targetId && canSee(player));
/** Who has hurt it most, of those who are still there. */
function nextTarget({ players }: Zone, monster: Monster): string | null {
  const others = players.filter((player) => canSee(player) && harmBy(monster, player.id) > 0);
  return others.sort((a, b) => harmBy(monster, b.id) - harmBy(monster, a.id))[0]?.id ?? null;
}

/** Sees the nearest player around it. */
function notice(zone: Zone, monster: Monster): boolean {
  const { position, definition } = monster;
  let target: Player | null = null;
  let nearest = definition.aggroRange;
  for (const player of zone.players) {
    if (!canSee(player)) continue;
    const far = distanceBetween(position, player.position);
    if (far > nearest) continue;
    // Someone who can never be reached does not count
    if (distanceBetween(monster.home, player.position) > definition.leashRange) continue;
    nearest = far;
    target = player;
  }
  if (!target) return false;
  monster.targetId = target.id;
  look(monster, target.position);
  enter(monster, 'alert');
  zone.events.push({ type: 'monster-alerted', monsterId: monster.id, at: { ...position } });
  return true;
}

function look(monster: Monster, target: Point) {
  const way = directionTo(monster.position, target);
  if (way.x !== 0 || way.y !== 0) monster.facing = way;
}

/** Turns away a little when something is in the way, so corners do not stop it. */
const TURNS = [0, 0.7, -0.7, 1.3, -1.3];

function walk(zone: Zone, monster: Monster, speed: number, ms: number) {
  const { position, definition, goal } = monster;
  const left = distanceBetween(position, goal);
  if (left < 0.5) return;
  const way = Math.min(left, (speed * (monster.slow?.share ?? 1) * ms) / 1000);
  if (way === 0) return;
  const { x, y } = directionTo(position, goal);
  for (const turn of TURNS) {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const next = { x: x * cos - y * sin, y: x * sin + y * cos };
    const ahead = { x: position.x + next.x * way, y: position.y + next.y * way };
    if (isBlocked(zone.obstacles, ahead, definition.radius)) continue;
    Object.assign(position, ahead);
    monster.facing = next;
    if (turn === 0) monster.stuckMs = Math.max(0, monster.stuckMs - ms);
    else monster.stuckMs += ms * 0.5;
    return;
  }
  monster.stuckMs += ms;
}

/** The warning on the ground is what counts, also when something stopped the monster. */
function strike(zone: Zone, monster: Monster, ms: number) {
  const { definition, strikeFrom, goal, position } = monster;
  const { kind, strikeMs, impactRadius } = definition.attack;
  const share = Math.min(1, monster.stateMs / strikeMs);
  const from = Math.max(0, share - ms / strikeMs);
  const way = { x: goal.x - strikeFrom.x, y: goal.y - strikeFrom.y };
  const step = share - from;
  moveBody(zone.obstacles, position, definition.radius, way.x * step, way.y * step);
  const hitAround = (place: Point) => {
    for (const player of zone.players) {
      const reach = impactRadius + player.hero.radius * 0.5;
      if (groundDistance(place, player.position) <= reach) hit(zone, monster, player);
    }
  };
  // A charge hits everything on its way, a leap only where it lands
  if (kind === 'charge') hitAround(position);
  if (share < 1) return;
  zone.events.push({ type: 'monster-landed', monsterId: monster.id, at: { ...position } });
  if (kind === 'leap') hitAround(goal);
  enter(monster, 'recover');
}

function hit(zone: Zone, { definition }: Monster, player: Player) {
  const { damage } = rollDamage(
    {
      power: definition.stats.power,
      coefficient: definition.attack.coefficient,
      defense: heroStats(zone, player).defense,
      criticalChance: 0,
    },
    zone.random,
  );
  hurtPlayer(zone, player, damage);
}

/** A hit by a player. The zone has already decided how much damage it does. */
export function hurtMonster(
  zone: Zone,
  player: Player,
  monster: Monster,
  damage: number,
  push: Point,
  {
    stunMs = 0,
    light,
    slow,
    breaks,
  }: Pick<SkillDefinition, 'stunMs' | 'light' | 'slow' | 'breaks'> = {},
) {
  if (monster.state === 'dead') return;
  const { harm } = monster;
  harm[player.id] = (harm[player.id] ?? 0) + Math.min(damage, monster.hp);
  monster.hp = Math.max(0, monster.hp - damage);
  monster.push = push;
  // It goes for whoever has hurt it most
  if (!targetOf(zone, monster) || harmBy(monster, player.id) > harmBy(monster, monster.targetId))
    monster.targetId = player.id;
  look(monster, player.position);
  if (slow && !(monster.slow && monster.slow.share < slow.share))
    monster.slow = { share: slow.share, leftMs: slow.durationMs };
  if (breaks && !(monster.broken && monster.broken.share > breaks.share))
    monster.broken = { share: breaks.share, leftMs: breaks.durationMs };
  if (monster.hp === 0) {
    enter(monster, 'dead');
    zone.events.push({
      type: 'monster-defeated',
      monsterId: monster.id,
      helpers: zone.players.filter(({ id }) => harmBy(monster, id) > 0).map(({ id }) => id),
      at: { ...monster.position },
    });
    reward(zone, monster);
  } else if (light) {
    // It only notices where that came from
    if (CALM.has(monster.state)) enter(monster, 'chase');
  } else if (monster.state !== 'strike') {
    // A small hit does not wake up who is stunned for longer
    const left = monster.state === 'stunned' ? monster.stunMs - monster.stateMs : 0;
    monster.stunMs = Math.max(left, stunMs, monster.definition.hitStunMs);
    enter(monster, 'stunned');
  }
}

const CALM = new Set<MonsterState>(['idle', 'patrol', 'alert', 'return']);
const harmBy = ({ harm }: Monster, playerId: string | null) => harm[playerId ?? ''] ?? 0;

/**
 * Everybody who helped and is still here gets their share of the EXP, and it counts for their quests.
 * The loot is rolled once, for one of them: the more someone has helped, the more likely it is theirs.
 */
function reward(zone: Zone, monster: Monster) {
  const { definition, position } = monster;
  const helpers = zone.players.filter(({ id }) => harmBy(monster, id) > 0);
  const all = helpers.reduce((sum, { id }) => sum + harmBy(monster, id), 0);
  let ticket = helpers.length > 1 ? nextRandom(zone.random) * all : 0;
  const owner = helpers.find(({ id }) => (ticket -= harmBy(monster, id)) < 0);
  if (owner) dropLoot(zone, owner.id, definition, position);
  for (const player of helpers) {
    noteDefeat(zone, player, definition.id);
    const share = harmBy(monster, player.id) / all;
    giveExperience(zone, player, Math.round(definition.experience * share));
  }
}

function slide(zone: Zone, monster: Monster, ms: number) {
  const { push } = monster;
  if (push.x === 0 && push.y === 0) return;
  const share = 1 - 2 ** (-ms / PUSH_HALF_MS);
  const [dx, dy] = [push.x * share, push.y * share];
  moveBody(zone.obstacles, monster.position, monster.definition.radius, dx, dy);
  push.x -= dx;
  push.y -= dy;
  if (Math.hypot(push.x, push.y) < 0.3) monster.push = { x: 0, y: 0 };
}

/** Somewhere near its home where it can stand. */
function randomPlace(zone: Zone, { home, definition }: Monster): Point {
  for (let i = 0; i < 6; i++) {
    const angle = nextRandom(zone.random) * Math.PI * 2;
    const far = Math.sqrt(nextRandom(zone.random)) * definition.patrolRadius;
    const place = { x: home.x + Math.cos(angle) * far, y: home.y + Math.sin(angle) * far };
    if (!isBlocked(zone.obstacles, place, definition.radius)) return place;
  }
  return { ...home };
}
