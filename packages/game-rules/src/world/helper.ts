import type { ClassDefinition, HelperDefinition, SkillDefinition } from '@aetheria/shared';
import { strike } from './attacks';
import { isBlocked, moveBody, walkTo } from './collision';
import { directionTo, distanceBetween, type Point } from './geometry';
import { isCalm, type Monster } from './monster';
import { attackMs, type Player } from './player';
import type { Zone } from './world';

export interface HelperAttack {
  skill: SkillDefinition;
  ageMs: number;
  struck: boolean;
  /** What it goes for, where it stood, and how much of a leap is done. */
  target: Point;
  leapt: number;
}

/** Somebody who fights for a player. Monsters do not see it: they go for its player. */
export interface Helper {
  id: number;
  playerId: string;
  definition: HelperDefinition;
  position: Point;
  facing: Point;
  walking: boolean;
  attack: HelperAttack | null;
  /** What its player has told it to do next. */
  order: { skill: SkillDefinition; target: Point | null } | null;
  /** Which monster it is after. */
  targetId: number | null;
  /** It rests so long before its next attack. */
  restMs: number;
  /** null = it stays as long as its player. */
  leftMs: number | null;
  instead: boolean;
  hurry: { share: number; leftMs: number } | null;
  stuckMs: number;
}

/** Where they wait around their player, one after the other. */
const PLACES = [
  { x: -30, y: 10 },
  { x: 30, y: 10 },
  { x: 0, y: -30 },
  { x: -46, y: -16 },
  { x: 46, y: -16 },
  { x: 0, y: 36 },
] as const;
/** It goes when its place is this far away, and stops when it is this near. */
const FOLLOW = { from: 24, to: 5 };
/** Farther than this it is at once with its player: behind a wall it would be of no use. */
const TOO_FAR = 250;
const STUCK_MS = 900;
/** Nobody can walk away from their helper. */
const CATCH_UP = 1.2;
/** An order without a goal takes what is this near to the place. */
const ORDER_NEAR = 70;

/** Every attack that somebody of this kind and their helpers can do. */
export function attacksOf({ basicAttack, skills, companion }: ClassDefinition): SkillDefinition[] {
  return [
    ...[basicAttack, ...skills, ...(companion ? [companion.attack] : [])],
    ...skills.flatMap(({ calls, orders }) => [calls?.helper.attack, orders?.attack]),
  ].filter((skill) => skill !== undefined);
}
export const helpersOf = ({ skills, companion }: ClassDefinition): HelperDefinition[] =>
  [companion, ...skills.map(({ calls }) => calls?.helper)].filter((one) => one !== undefined);

function appear(
  zone: Zone,
  player: Player,
  definition: HelperDefinition,
  { leftMs, instead }: Pick<Helper, 'leftMs' | 'instead'>,
) {
  const place = placeFor(player, ownedBy(zone, player).length);
  const free = !isBlocked(zone.obstacles, place, definition.radius);
  const position = free ? place : { ...player.position };
  zone.helpers.push({
    ...{ id: ++zone.lastHelperId, playerId: player.id, definition, position },
    ...{ facing: { ...player.facing }, walking: false, attack: null, order: null },
    ...{ targetId: null, restMs: 350, leftMs, instead, hurry: null, stuckMs: 0 },
  });
  zone.events.push({
    ...{ type: 'helper-came', playerId: player.id, helperId: definition.id },
    at: { ...position },
  });
}

const ownedBy = ({ helpers }: Zone, { id }: Player) =>
  helpers.filter(({ playerId }) => playerId === id);
function placeFor({ position }: Player, index: number): Point {
  const { x, y } = PLACES[index % PLACES.length] ?? PLACES[0];
  return { x: position.x + x, y: position.y + y };
}

function dismiss(zone: Zone, goes: (helper: Helper) => boolean) {
  zone.helpers = zone.helpers.filter((helper) => {
    if (!goes(helper)) return true;
    const { playerId, definition, position } = helper;
    zone.events.push({
      ...{ type: 'helper-left', playerId, helperId: definition.id },
      at: { ...position },
    });
    return false;
  });
}

export function callHelpers(
  zone: Zone,
  player: Player,
  { helper, count, lastsMs, instead: alone }: NonNullable<SkillDefinition['calls']>,
) {
  const instead = alone === true;
  dismiss(
    zone,
    ({ playerId, definition, leftMs }) =>
      playerId === player.id && (definition.id === helper.id || (instead && leftMs === null)),
  );
  for (let i = 0; i < count; i++) appear(zone, player, helper, { leftMs: lastsMs, instead });
}

/** target: where the player points. */
export function orderHelpers(
  zone: Zone,
  player: Player,
  { range, attack, hurry }: NonNullable<SkillDefinition['orders']>,
  target: Point,
) {
  for (const helper of ownedBy(zone, player)) {
    if (hurry) helper.hurry = { share: hurry.share, leftMs: hurry.durationMs };
    if (attack) helper.order = { skill: attack, target: range > 0 ? target : null };
  }
}

export function stepHelpers(zone: Zone, ms: number) {
  const owners = new Map(zone.players.map((player) => [player.id, player]));
  // Who has left the map takes them along without a word
  zone.helpers = zone.helpers.filter(({ playerId }) => owners.has(playerId));
  dismiss(zone, (helper) => {
    if (helper.leftMs !== null) helper.leftMs -= ms;
    return (
      owners.get(helper.playerId)?.defeatedMs !== null ||
      (helper.leftMs !== null && helper.leftMs <= 0)
    );
  });
  for (const player of zone.players) {
    const { companion } = player.hero;
    if (!companion || player.defeatedMs !== null) continue;
    if (ownedBy(zone, player).some(({ leftMs, instead }) => leftMs === null || instead)) continue;
    appear(zone, player, companion, { leftMs: null, instead: false });
  }
  const places = new Map<string, number>();
  for (const helper of zone.helpers) {
    const owner = owners.get(helper.playerId);
    if (!owner) continue;
    const place = places.get(owner.id) ?? 0;
    places.set(owner.id, place + 1);
    stepHelper(zone, owner, helper, placeFor(owner, place), ms);
  }
  keepApart(zone);
}

function stepHelper(zone: Zone, owner: Player, helper: Helper, home: Point, ms: number) {
  const { definition, position } = helper;
  if (helper.hurry && (helper.hurry.leftMs -= ms) <= 0) helper.hurry = null;
  const pace = helper.hurry?.share ?? 1;
  helper.restMs = Math.max(0, helper.restMs - ms * pace);
  helper.walking = false;
  if (helper.attack) return stepAttack(zone, owner, helper, helper.attack, ms * pace);

  const fromOwner = distanceBetween(position, owner.position);
  if (fromOwner > TOO_FAR || helper.stuckMs > STUCK_MS) {
    helper.position = { ...owner.position };
    helper.stuckMs = 0;
    helper.targetId = null;
    return;
  }
  const { order } = helper;
  if (order) {
    helper.order = null;
    const goal = order.target ?? position;
    const meant = nearest(zone.monsters.filter(isThere), goal, ORDER_NEAR);
    begin(zone, helper, order.skill, meant?.position ?? goal);
    return;
  }
  const target = choose(zone, owner, helper);
  helper.targetId = target?.id ?? null;
  const walk = (goal: Point, speed: number) => {
    walkTo(zone.obstacles, helper, definition.radius, goal, speed * pace, ms);
    helper.walking = true;
  };
  if (target) {
    const far = distanceBetween(position, target.position) - target.definition.radius;
    if (far > reachOf(definition.attack)) walk(target.position, definition.moveSpeed);
    else {
      helper.stuckMs = 0;
      if (helper.restMs <= 0) begin(zone, helper, definition.attack, target.position);
      else look(helper, target.position);
    }
    return;
  }
  const way = distanceBetween(position, home);
  if (way > FOLLOW.from || (way > FOLLOW.to && helper.stuckMs === 0 && owner.walking))
    walk(home, Math.max(definition.moveSpeed, owner.hero.moveSpeed * CATCH_UP));
  else helper.stuckMs = 0;
}

const isThere = ({ state }: Monster) => state !== 'dead';
function nearest(monsters: readonly Monster[], from: Point, within: number): Monster | null {
  let best: Monster | null = null;
  let least = within;
  for (const monster of monsters) {
    const far = distanceBetween(from, monster.position);
    if (far > least) continue;
    least = far;
    best = monster;
  }
  return best;
}

/**
 * It stays with one monster until that is gone, or too far from its player. The next one is whichever is
 * nearest to the player, so all helpers go for the same.
 */
function choose({ monsters }: Zone, { position }: Player, helper: Helper): Monster | null {
  const { sees, eager } = helper.definition;
  const wanted = monsters.filter(
    (monster) =>
      isThere(monster) &&
      monster.state !== 'return' &&
      (eager || !isCalm(monster)) &&
      distanceBetween(position, monster.position) <= sees,
  );
  return wanted.find(({ id }) => id === helper.targetId) ?? nearest(wanted, position, sees);
}

/** From how far away it begins an attack. */
function reachOf({ shot, field, leap, reach }: SkillDefinition): number {
  if (shot) return shot.range * 0.8;
  if (field && field.range > 0) return field.range * 0.9;
  return leap ? leap.range : reach * 0.6;
}

function look(helper: Helper, at: Point) {
  const way = directionTo(helper.position, at);
  if (way.x !== 0 || way.y !== 0) helper.facing = way;
}

function begin(zone: Zone, helper: Helper, skill: SkillDefinition, target: Point) {
  look(helper, target);
  helper.attack = { skill, ageMs: 0, struck: false, target: { ...target }, leapt: 0 };
  zone.events.push({
    ...{ type: 'helper-started', playerId: helper.playerId, skillId: skill.id },
    ...{ at: { ...helper.position }, facing: { ...helper.facing } },
  });
}

function stepAttack(zone: Zone, owner: Player, helper: Helper, attack: HelperAttack, ms: number) {
  const { skill, target } = attack;
  attack.ageMs += ms;
  if (skill.leap && !attack.struck) leap(zone, helper, attack, skill.leap);
  if (!attack.struck && attack.ageMs >= skill.startupMs) {
    attack.struck = true;
    const done = {
      ...{ skill, at: { ...helper.position }, facing: { ...helper.facing } },
      target: { ...target },
    };
    zone.events.push({
      ...{ type: 'helper-struck', playerId: owner.id, skillId: skill.id },
      ...{ at: done.at, facing: done.facing, target: done.target },
    });
    strike(zone, owner, { ...done, hidden: false, blow: 0 });
  }
  if (attack.ageMs < attackMs(skill)) return;
  helper.attack = null;
  helper.restMs = Math.max(helper.restMs, helper.definition.attack.cooldownMs);
}

/** In the last takesMs before the blow it flies to its target. */
function leap(
  { obstacles }: Zone,
  helper: Helper,
  attack: HelperAttack,
  { range, beyond, takesMs }: NonNullable<SkillDefinition['leap']>,
) {
  const from = attack.skill.startupMs - takesMs;
  if (attack.ageMs < from) return;
  const share = takesMs === 0 ? 1 : Math.min(1, (attack.ageMs - from) / takesMs);
  const left = distanceBetween(helper.position, attack.target) + beyond;
  if (left <= 0 || attack.leapt >= 1) return;
  // The part of what is left, so that it lands at the target however it was held up
  const part = (share - attack.leapt) / (1 - attack.leapt);
  attack.leapt = share;
  const way = Math.min(left, range) * part;
  const { x, y } = directionTo(helper.position, attack.target);
  moveBody(obstacles, helper.position, helper.definition.radius, x * way, y * way);
}

/** Those of one player do not stand inside each other. */
function keepApart({ helpers, obstacles }: Zone) {
  for (const [i, a] of helpers.entries())
    for (const b of helpers.slice(i + 1)) {
      if (a.playerId !== b.playerId || a.attack || b.attack) continue;
      const wanted = a.definition.radius + b.definition.radius + 4;
      if (distanceBetween(a.position, b.position) >= wanted) continue;
      const way = directionTo(a.position, b.position);
      const { x, y } = way.x === 0 && way.y === 0 ? { x: 1, y: 0 } : way;
      moveBody(obstacles, a.position, a.definition.radius, -x * 0.6, -y * 0.6);
      moveBody(obstacles, b.position, b.definition.radius, x * 0.6, y * 0.6);
    }
}
