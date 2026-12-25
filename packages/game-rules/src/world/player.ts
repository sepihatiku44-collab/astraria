import type {
  Appearance,
  BuffDefinition,
  ClassDefinition,
  LeapDefinition,
  SkillDefinition,
  OwnedGear,
  WornGear,
} from '@aetheria/shared';
import type { Bag } from '../progress/bag';
import { useItem } from '../progress/items';
import { gearStrength } from '../progress/strength';
import type { QuestProgress } from '../progress/quests';
import { limitToOne, type Point } from './geometry';
import { moveBody } from './collision';
import type { Zone } from './world';

/** What someone wants to do in a step. A server will get the same from every browser. */
export interface PlayerInput {
  moveX: number;
  moveY: number;
  attack: boolean;
  /** Place on the hotbar, from 1. */
  skillSlot: number | null;
  dash: boolean;
  /** Something from the bag. */
  useItem: string | null;
  respawn: boolean;
  /** Where an attack is meant to go, seen from the hero. null = straight ahead. */
  aim: Point | null;
}
export const NO_INPUT: Readonly<PlayerInput> = {
  moveX: 0,
  moveY: 0,
  attack: false,
  skillSlot: null,
  dash: false,
  useItem: null,
  respawn: false,
  aim: null,
};

export interface PlayerAttack {
  skill: SkillDefinition;
  ageMs: number;
  /** How many blows of it have been struck. */
  struck: number;
  aim: Point | null;
  /** Whom a cut in passing has hit. Only the world that decides about hits knows it. */
  met?: number[];
}
/** The moment in which an attack happens. */
export interface Strike {
  skill: SkillDefinition;
  at: Point;
  facing: Point;
  /** Where something that stays on the ground is put. */
  target: Point;
  /** They were hidden until now. */
  hidden: boolean;
  /** Which blow of the attack it is, from 0. */
  blow: number;
  /** Whom this attack must not hit again. */
  met?: number[];
}

export interface ActiveBuff {
  /** The skill or the item that it comes from. */
  id: string;
  definition: BuffDefinition;
  leftMs: number;
}

export interface Player {
  id: string;
  name: string;
  look: Appearance;
  hero: ClassDefinition;
  position: Point;
  /** Where they look, length 1. */
  facing: Point;
  walking: boolean;
  hp: number;
  /** What is seen. */
  worn: WornGear;
  /** What makes them stronger. */
  armed: WornGear;
  level: number;
  /** Base EXP since the last level. */
  experience: number;
  coins: number;
  bag: Bag;
  /** Gear that they have found, and how good it is. */
  owned: OwnedGear;
  quests: Record<string, QuestProgress>;
  attack: PlayerAttack | null;
  /** A dash that is going on, and where it goes. */
  dash: { ageMs: number; way: Point } | null;
  /** An attack that was asked for a little too early. It starts as soon as it can. */
  waiting: { skill: SkillDefinition; leftMs: number; aim: Point | null } | null;
  /** Time left for each skill. */
  cooldowns: Record<string, number>;
  /** The newest is last. The same skill again renews its buff, it never counts twice. */
  buffs: ActiveBuff[];
  /** Nothing can hit them so long after a hit. */
  safeMs: number;
  hurtMs: number;
  /** null while alive. */
  defeatedMs: number | null;
  /** The portal that they stand in. */
  atPortal: string | null;
  /** They have stepped through a portal, and belong on this map now. */
  travel: { mapId: string; to: Point } | null;
  /** How far each quest was in the last step. */
  questTexts: Record<string, string>;
}

/** An early press counts this long. */
const INPUT_BUFFER_MS = 220;
export const SAFE_AFTER_HIT_MS = 900;
const HURT_MS = 260;
/** Share of the speed while walking and hurt. */
const HURT_SPEED = 0.55;
export const RESPAWN_AFTER_MS = 1200;

/** Who somebody is, whatever they have done so far. */
export type Identity = Pick<Player, 'id' | 'name' | 'look'> & { classId: string };

export function createPlayer(
  { id, name, look }: Omit<Identity, 'classId'>,
  hero: ClassDefinition,
  spawn: Point,
  worn: WornGear,
): Player {
  return {
    ...{ id, name, look, hero },
    position: { ...spawn },
    facing: { x: 0, y: 1 },
    walking: false,
    hp: hero.stats.maxHp,
    ...{ worn, armed: {}, owned: {} },
    ...{ level: 1, experience: 0, coins: 0, bag: [], quests: {} },
    attack: null,
    dash: null,
    waiting: null,
    cooldowns: {},
    buffs: [],
    safeMs: 0,
    hurtMs: 0,
    defeatedMs: null,
    ...{ atPortal: null, travel: null, questTexts: {} },
  };
}

/** The numbers of a player at their level, with their gear. */
export function heroStats(
  { content }: Pick<Zone, 'content'>,
  player: Player,
): ClassDefinition['stats'] {
  const { growth } = content.levels;
  const { hero } = player;
  const levels = player.level - 1;
  const more = gearStrength(content, player);
  return {
    maxHp: hero.stats.maxHp + growth.maxHp * levels + more.maxHp,
    power: hero.stats.power + growth.power * levels + more.power,
    defense: hero.stats.defense + growth.defense * levels + more.defense,
    criticalChance: hero.stats.criticalChance + more.criticalChance,
  };
}

export const canRespawn = ({ defeatedMs }: Player) =>
  defeatedMs !== null && defeatedMs >= RESPAWN_AFTER_MS;

const productOf = ({ buffs }: Pick<Player, 'buffs'>, kind: 'tempo' | 'haste') =>
  buffs.reduce((share, { definition }) => share * (definition[kind] ?? 1), 1);
/** How fast somebody attacks. 1 = as usual. */
export const tempoOf = (player: Pick<Player, 'buffs'>) => productOf(player, 'tempo');
export const isHidden = ({ buffs }: Pick<Player, 'buffs'>) =>
  buffs.some(({ definition }) => definition.hidden);
export const criticalOf = (zone: Zone, player: Player) =>
  player.buffs.reduce(
    (sum, { definition }) => sum + (definition.critical ?? 0),
    heroStats(zone, player).criticalChance,
  );

export const attackMs = ({ startupMs, recoveryMs }: SkillDefinition) => startupMs + recoveryMs;

/** Moves the player one step. Returns the attack that hits in this step. */
export function stepPlayer(
  zone: Zone,
  player: Player,
  input: PlayerInput,
  ms: number,
): Strike | null {
  const { hero } = player;
  for (const [id, left] of Object.entries(player.cooldowns)) {
    player.cooldowns[id] = Math.max(0, left - ms);
  }
  player.safeMs = Math.max(0, player.safeMs - ms);
  player.hurtMs = Math.max(0, player.hurtMs - ms);

  if (player.defeatedMs !== null) {
    player.defeatedMs += ms;
    if (input.respawn && canRespawn(player)) respawn(zone, player);
    return null;
  }

  // Whoever takes off armour has no more than what is left
  player.hp = Math.min(player.hp, heroStats(zone, player).maxHp);
  stepBuffs(zone, player, ms);
  readAttacks(zone, player, input, ms);
  if (input.useItem !== null) useItem(zone, player, input.useItem);
  // Bad numbers from outside must never get into the position
  const wish = limitToOne({ x: finite(input.moveX), y: finite(input.moveY) });
  const wants = wish.x !== 0 || wish.y !== 0;

  if (input.dash) startDash(zone, player, wants ? unit(wish) : player.facing);
  if (player.dash) {
    stepDash(zone, player, player.dash, ms);
    return null;
  }

  const { waiting } = player;
  if (!player.attack && waiting && !((player.cooldowns[waiting.skill.id] ?? 0) > 0)) {
    // A press together with a direction attacks that way
    if (waiting.aim) player.facing = unit(waiting.aim);
    else if (wants) player.facing = unit(wish);
    player.waiting = null;
    player.attack = { skill: waiting.skill, ageMs: 0, struck: 0, aim: waiting.aim };
    if (waiting.skill.cooldownMs > 0) player.cooldowns[waiting.skill.id] = waiting.skill.cooldownMs;
    zone.events.push({
      type: 'attack-started',
      playerId: player.id,
      skillId: waiting.skill.id,
      at: { ...player.position },
      facing: { ...player.facing },
    });
  }

  if (player.attack) return stepAttack(zone, player, player.attack, ms * tempoOf(player));

  player.walking = wants;
  if (wants) {
    player.facing = unit(wish);
    const speed =
      hero.moveSpeed * productOf(player, 'haste') * (player.hurtMs > 0 ? HURT_SPEED : 1);
    const way = (speed * ms) / 1000;
    moveBody(zone.obstacles, player.position, hero.radius, wish.x * way, wish.y * way);
  }
  return null;
}

function startDash({ events }: Zone, player: Player, way: Point) {
  const { hero } = player;
  if (player.dash) return;
  if ((player.cooldowns[hero.dash.id] ?? 0) > 0) {
    events.push({ type: 'refused', playerId: player.id, reason: 'cooldown' });
    return;
  }
  player.cooldowns[hero.dash.id] = hero.dash.cooldownMs;
  player.attack = null;
  player.waiting = null;
  player.walking = false;
  player.facing = way;
  player.dash = { ageMs: 0, way };
  events.push({
    type: 'dashed',
    playerId: player.id,
    at: { ...player.position },
    facing: { ...way },
  });
}

/** Fast at first, then slower. */
function stepDash(
  { obstacles }: Zone,
  player: Player,
  dash: { ageMs: number; way: Point },
  ms: number,
) {
  const { hero } = player;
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

function stepBuffs(zone: Zone, player: Player, ms: number) {
  const { events } = zone;
  if (player.buffs.length === 0) return;
  const { maxHp } = heroStats(zone, player);
  for (const buff of player.buffs) {
    const healing = (buff.definition.healing * Math.min(ms, buff.leftMs)) / 1000;
    player.hp = Math.min(maxHp, player.hp + healing);
    buff.leftMs -= ms;
    if (buff.leftMs > 0) continue;
    events.push({
      type: 'buff-ended',
      playerId: player.id,
      buffId: buff.id,
      at: { ...player.position },
    });
  }
  player.buffs = player.buffs.filter(({ leftMs }) => leftMs > 0);
}

export function giveBuff({ events }: Zone, player: Player, id: string, definition: BuffDefinition) {
  const others = player.buffs.filter((buff) => buff.id !== id);
  player.buffs = [...others, { id, definition, leftMs: definition.durationMs }];
  events.push({
    type: 'buff-started',
    playerId: player.id,
    buffId: id,
    at: { ...player.position },
  });
}

function readAttacks({ events }: Zone, player: Player, input: PlayerInput, ms: number) {
  const { hero } = player;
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
    events.push({ type: 'refused', playerId: player.id, reason: 'cooldown' });
    return;
  }
  const { aim } = input;
  const real = aim !== null && Number.isFinite(aim.x + aim.y) && (aim.x !== 0 || aim.y !== 0);
  player.waiting = { skill: wanted, leftMs: INPUT_BUFFER_MS, aim: real ? { ...aim } : null };
}

function stepAttack(zone: Zone, player: Player, attack: PlayerAttack, ms: number): Strike | null {
  const { hero } = player;
  const { skill } = attack;
  player.walking = false;
  const before = attack.ageMs;
  attack.ageMs += ms;
  // The step forward ends when the attack hits
  if (skill.lunge > 0 && before < skill.startupMs) {
    const share = Math.min(ms, skill.startupMs - before) / skill.startupMs;
    const way = skill.lunge * share;
    const { x, y } = player.facing;
    moveBody(zone.obstacles, player.position, hero.radius, x * way, y * way);
  }
  const { combo } = skill;
  if (skill.leap && attack.struck === 0) leap(zone, player, attack, skill.leap, before);
  if (combo && combo.way > 0) {
    const lasts = (combo.strikes - 1) * combo.everyMs;
    const gone = (ageMs: number) => Math.min(lasts, Math.max(0, ageMs - skill.startupMs));
    const way = (combo.way * (gone(attack.ageMs) - gone(before))) / lasts;
    const { x, y } = player.facing;
    moveBody(zone.obstacles, player.position, hero.radius, x * way, y * way);
  }
  let done: Strike | null = null;
  // At most one blow in a step: they are never so close together
  if (
    attack.struck < (combo?.strikes ?? 1) &&
    attack.ageMs >= skill.startupMs + attack.struck * (combo?.everyMs ?? 0)
  ) {
    const blow = attack.struck++;
    const at = { ...player.position };
    const target = placeOf(player, attack);
    done = { skill, at, facing: { ...player.facing }, target, blow, hidden: isHidden(player) };
    if (combo?.once) done.met = attack.met ??= [];
    zone.events.push({
      type: 'attack-struck',
      playerId: player.id,
      skillId: skill.id,
      ...{ at: done.at, facing: done.facing, target: done.target, blow },
    });
    if (done.hidden && skill.coefficient > 0) endHiding(zone, player);
    if (skill.buff && blow === 0) giveBuff(zone, player, skill.id, skill.buff);
  }
  if (attack.ageMs >= attackMs(skill)) player.attack = null;
  return done;
}

/** Goes to the target, a part of the way in each step. Behind it they turn round. */
function leap(
  { obstacles }: Zone,
  player: Player,
  { ageMs, aim, skill }: PlayerAttack,
  { range, beyond, takesMs }: LeapDefinition,
  before: number,
) {
  const from = skill.startupMs - takesMs;
  if (ageMs < from) return;
  const done = (age: number) =>
    takesMs === 0 ? 1 : Math.min(1, Math.max(0, age - from) / takesMs);
  const share = takesMs === 0 ? Number(ageMs >= skill.startupMs) : done(ageMs) - done(before);
  if (share <= 0) return;
  const { facing } = player;
  const way = aim ? unit(aim) : facing;
  const far = aim ? Math.max(0, Math.min(range, Math.hypot(aim.x, aim.y)) + beyond) : range * 0.6;
  moveBody(
    obstacles,
    player.position,
    player.hero.radius,
    ...([way.x * far * share, way.y * far * share] as const),
  );
  if (aim && beyond > 0 && ageMs >= skill.startupMs) player.facing = { x: -way.x, y: -way.y };
}

function endHiding({ events }: Zone, player: Player) {
  const at = { ...player.position };
  for (const { id, definition } of player.buffs)
    if (definition.hidden) events.push({ type: 'buff-ended', playerId: player.id, buffId: id, at });
  player.buffs = player.buffs.filter(({ definition }) => !definition.hidden);
}

/** Where a field is put: never farther away than the skill allows, whatever was asked for. */
function placeOf({ position, facing }: Player, { skill, aim }: PlayerAttack): Point {
  const range = skill.field?.range ?? skill.orders?.range ?? 0;
  const way = aim ?? { x: facing.x * range * 0.6, y: facing.y * range * 0.6 };
  const share = Math.min(1, range / (Math.hypot(way.x, way.y) || 1));
  return { x: position.x + way.x * share, y: position.y + way.y * share };
}

/** Someone or something hurts the player. */
export function hurtPlayer({ events }: Zone, player: Player, fullDamage: number) {
  if (player.defeatedMs !== null || player.dash || player.safeMs > 0) return;
  const share = buffShare(player, 'damageTaken');
  const damage = Math.max(1, Math.floor(fullDamage * share));
  player.hp = Math.max(0, player.hp - damage);
  player.safeMs = SAFE_AFTER_HIT_MS;
  player.hurtMs = HURT_MS;
  const at = { ...player.position };
  events.push({ type: 'player-hit', playerId: player.id, damage, guarded: share < 1, at });
  if (player.hp > 0) return;
  player.defeatedMs = 0;
  player.attack = null;
  player.waiting = null;
  player.walking = false;
  player.buffs = [];
  events.push({ type: 'player-defeated', playerId: player.id, at });
}

function respawn(zone: Zone, player: Player) {
  const { map } = zone;
  Object.assign(player, {
    ...{ position: { ...map.spawn }, facing: { x: 0, y: 1 }, hp: heroStats(zone, player).maxHp },
    ...{ defeatedMs: null, hurtMs: 0, safeMs: SAFE_AFTER_HIT_MS * 2, cooldowns: {} },
  });
  zone.events.push({ type: 'player-respawned', playerId: player.id, at: { ...map.spawn } });
}

const finite = (value: number) => (Number.isFinite(value) ? value : 0);
const unit = ({ x, y }: Point): Point => {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
};
