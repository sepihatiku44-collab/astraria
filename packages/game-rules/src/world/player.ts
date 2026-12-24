import type { BuffDefinition, ClassDefinition, SkillDefinition, WornGear } from '@aetheria/shared';
import { limitToOne, type Point } from './geometry';
import { moveBody } from './collision';
import type { World } from './world';

/** What someone wants to do in a step. A server will get the same from every browser. */
export interface PlayerInput {
  moveX: number;
  moveY: number;
  attack: boolean;
  /** Place on the hotbar, from 1. */
  skillSlot: number | null;
  dash: boolean;
  respawn: boolean;
}
export const NO_INPUT: Readonly<PlayerInput> = {
  moveX: 0,
  moveY: 0,
  attack: false,
  skillSlot: null,
  dash: false,
  respawn: false,
};

export interface PlayerAttack {
  skill: SkillDefinition;
  ageMs: number;
  struck: boolean;
}

export interface ActiveBuff {
  /** The skill that it comes from. */
  id: string;
  definition: BuffDefinition;
  leftMs: number;
}

export interface Player {
  position: Point;
  /** Where they look, length 1. */
  facing: Point;
  walking: boolean;
  hp: number;
  worn: WornGear;
  attack: PlayerAttack | null;
  /** A dash that is going on, and where it goes. */
  dash: { ageMs: number; way: Point } | null;
  /** An attack that was asked for a little too early. It starts as soon as it can. */
  waiting: { skill: SkillDefinition; leftMs: number } | null;
  /** Time left for each skill. */
  cooldowns: Record<string, number>;
  /** The newest is last. The same skill again renews its buff, it never counts twice. */
  buffs: ActiveBuff[];
  /** Nothing can hit them so long after a hit. */
  safeMs: number;
  hurtMs: number;
  /** null while alive. */
  defeatedMs: number | null;
}

/** An early press counts this long. */
const INPUT_BUFFER_MS = 220;
export const SAFE_AFTER_HIT_MS = 900;
const HURT_MS = 260;
/** Share of the speed while walking and hurt. */
const HURT_SPEED = 0.55;
export const RESPAWN_AFTER_MS = 1200;

export function createPlayer(hero: ClassDefinition, spawn: Point, worn: WornGear): Player {
  return {
    position: { ...spawn },
    facing: { x: 0, y: 1 },
    walking: false,
    hp: hero.stats.maxHp,
    worn,
    attack: null,
    dash: null,
    waiting: null,
    cooldowns: {},
    buffs: [],
    safeMs: 0,
    hurtMs: 0,
    defeatedMs: null,
  };
}

export const canRespawn = ({ defeatedMs }: Player) =>
  defeatedMs !== null && defeatedMs >= RESPAWN_AFTER_MS;

export const attackMs = ({ startupMs, recoveryMs }: SkillDefinition) => startupMs + recoveryMs;

/** Moves the player one step. Returns the attack that hits in this step. */
export function stepPlayer(world: World, input: PlayerInput, ms: number): SkillDefinition | null {
  const { player, hero } = world;
  for (const [id, left] of Object.entries(player.cooldowns)) {
    player.cooldowns[id] = Math.max(0, left - ms);
  }
  player.safeMs = Math.max(0, player.safeMs - ms);
  player.hurtMs = Math.max(0, player.hurtMs - ms);

  if (player.defeatedMs !== null) {
    player.defeatedMs += ms;
    if (input.respawn && canRespawn(player)) respawn(world);
    return null;
  }

  stepBuffs(world, ms);
  readAttacks(world, input, ms);
  // Bad numbers from outside must never get into the position
  const wish = limitToOne({ x: finite(input.moveX), y: finite(input.moveY) });
  const wants = wish.x !== 0 || wish.y !== 0;

  if (input.dash) startDash(world, wants ? unit(wish) : player.facing);
  if (player.dash) {
    stepDash(world, player.dash, ms);
    return null;
  }

  const { waiting } = player;
  if (!player.attack && waiting && !((player.cooldowns[waiting.skill.id] ?? 0) > 0)) {
    // A press together with a direction attacks that way
    if (wants) player.facing = unit(wish);
    player.waiting = null;
    player.attack = { skill: waiting.skill, ageMs: 0, struck: false };
    if (waiting.skill.cooldownMs > 0) player.cooldowns[waiting.skill.id] = waiting.skill.cooldownMs;
    world.events.push({
      type: 'attack-started',
      skillId: waiting.skill.id,
      at: { ...player.position },
      facing: { ...player.facing },
    });
  }

  if (player.attack) return stepAttack(world, player.attack, ms);

  player.walking = wants;
  if (wants) {
    player.facing = unit(wish);
    const speed = hero.moveSpeed * (player.hurtMs > 0 ? HURT_SPEED : 1);
    const way = (speed * ms) / 1000;
    moveBody(world.obstacles, player.position, hero.radius, wish.x * way, wish.y * way);
  }
  return null;
}

function startDash({ player, hero, events }: World, way: Point) {
  if (player.dash) return;
  if ((player.cooldowns[hero.dash.id] ?? 0) > 0) {
    events.push({ type: 'refused', reason: 'cooldown' });
    return;
  }
  player.cooldowns[hero.dash.id] = hero.dash.cooldownMs;
  player.attack = null;
  player.waiting = null;
  player.walking = false;
  player.facing = way;
  player.dash = { ageMs: 0, way };
  events.push({ type: 'dashed', at: { ...player.position }, facing: { ...way } });
}

/** Fast at first, then slower. */
function stepDash(
  { player, hero, obstacles }: World,
  dash: { ageMs: number; way: Point },
  ms: number,
) {
  const { distance, durationMs } = hero.dash;
  const done = (ageMs: number) => 1 - (1 - Math.min(1, ageMs / durationMs)) ** 2;
  const far = distance * (done(dash.ageMs + ms) - done(dash.ageMs));
  dash.ageMs += ms;
  moveBody(obstacles, player.position, hero.radius, dash.way.x * far, dash.way.y * far);
  if (dash.ageMs >= durationMs) player.dash = null;
}

/** All buffs of a kind together. */
export const buffShare = ({ buffs }: Player, kind: 'damageTaken' | 'damageDealt') =>
  buffs.reduce((share, { definition }) => share * definition[kind], 1);

function stepBuffs({ player, hero, events }: World, ms: number) {
  if (player.buffs.length === 0) return;
  for (const buff of player.buffs) {
    const healing = (buff.definition.healing * Math.min(ms, buff.leftMs)) / 1000;
    player.hp = Math.min(hero.stats.maxHp, player.hp + healing);
    buff.leftMs -= ms;
    if (buff.leftMs > 0) continue;
    events.push({ type: 'buff-ended', buffId: buff.id, at: { ...player.position } });
  }
  player.buffs = player.buffs.filter(({ leftMs }) => leftMs > 0);
}

function giveBuff({ player, events }: World, id: string, definition: BuffDefinition) {
  const others = player.buffs.filter((buff) => buff.id !== id);
  player.buffs = [...others, { id, definition, leftMs: definition.durationMs }];
  events.push({ type: 'buff-started', buffId: id, at: { ...player.position } });
}

function readAttacks({ player, hero, events }: World, input: PlayerInput, ms: number) {
  if (player.waiting) {
    player.waiting.leftMs -= ms;
    if (player.waiting.leftMs <= 0) player.waiting = null;
  }
  const slotted = input.skillSlot === null ? undefined : hero.skills[input.skillSlot - 1];
  // Holding the attack button must not push a skill out of the queue
  const skillWaits = player.waiting !== null && player.waiting.skill.id !== hero.basicAttack.id;
  const wanted = slotted ?? (input.attack && !skillWaits ? hero.basicAttack : null);
  if (!wanted) return;
  if ((player.cooldowns[wanted.id] ?? 0) > INPUT_BUFFER_MS) {
    events.push({ type: 'refused', reason: 'cooldown' });
    return;
  }
  player.waiting = { skill: wanted, leftMs: INPUT_BUFFER_MS };
}

function stepAttack(world: World, attack: PlayerAttack, ms: number): SkillDefinition | null {
  const { player, hero } = world;
  const { skill } = attack;
  player.walking = false;
  const before = attack.ageMs;
  attack.ageMs += ms;
  // The step forward ends when the attack hits
  if (skill.lunge > 0 && before < skill.startupMs) {
    const share = Math.min(ms, skill.startupMs - before) / skill.startupMs;
    const way = skill.lunge * share;
    const { x, y } = player.facing;
    moveBody(world.obstacles, player.position, hero.radius, x * way, y * way);
  }
  const strikes = !attack.struck && attack.ageMs >= skill.startupMs;
  if (strikes) {
    attack.struck = true;
    world.events.push({
      type: 'attack-struck',
      skillId: skill.id,
      at: { ...player.position },
      facing: { ...player.facing },
    });
    if (skill.buff) giveBuff(world, skill.id, skill.buff);
  }
  if (attack.ageMs >= attackMs(skill)) player.attack = null;
  return strikes ? skill : null;
}

/** Someone or something hurts the player. */
export function hurtPlayer({ player, events }: World, fullDamage: number) {
  if (player.defeatedMs !== null || player.dash || player.safeMs > 0) return;
  const share = buffShare(player, 'damageTaken');
  const damage = Math.max(1, Math.floor(fullDamage * share));
  player.hp = Math.max(0, player.hp - damage);
  player.safeMs = SAFE_AFTER_HIT_MS;
  player.hurtMs = HURT_MS;
  const at = { ...player.position };
  events.push({ type: 'player-hit', damage, guarded: share < 1, at });
  if (player.hp > 0) return;
  player.defeatedMs = 0;
  player.attack = null;
  player.waiting = null;
  player.walking = false;
  player.buffs = [];
  events.push({ type: 'player-defeated', at });
}

function respawn(world: World) {
  world.player = createPlayer(world.hero, world.map.spawn, world.player.worn);
  world.player.safeMs = SAFE_AFTER_HIT_MS * 2;
  world.events.push({ type: 'player-respawned', at: { ...world.map.spawn } });
}

const finite = (value: number) => (Number.isFinite(value) ? value : 0);
const unit = ({ x, y }: Point): Point => {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
};
