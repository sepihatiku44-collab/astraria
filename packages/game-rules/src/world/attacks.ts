import type { SkillDefinition } from '@aetheria/shared';
import { rollDamage } from '../damage';
import { directionTo, distanceBetween, groundDistance, isInArc, type Point } from './geometry';
import { callHelpers, orderHelpers } from './helper';
import { hurtMonster, type Monster } from './monster';
import { buffShare, criticalOf, giveBuff, heroStats, type Player, type Strike } from './player';
import type { Zone } from './world';

/** Something that flies. */
export interface Shot {
  playerId: string;
  skill: SkillDefinition;
  position: Point;
  /** Length 1. */
  way: Point;
  /** How far it still flies. */
  left: number;
  /** Nobody is hit twice by the same shot. */
  met: number[];
}

/** Something that goes on at a place. */
export interface Field {
  playerId: string;
  skill: SkillDefinition;
  position: Point;
  ageMs: number;
  /** Until the next strike. */
  nextMs: number;
  strikesLeft: number;
  /** A trap that nobody has stepped on yet. */
  waiting: boolean;
}

const near = (from: Point, radius: number) => (monster: Monster) =>
  monster.state !== 'dead' &&
  groundDistance(from, monster.position) <= radius + monster.definition.radius;

const byDistance = (from: Point) => (a: Monster, b: Monster) =>
  distanceBetween(from, a.position) - distanceBetween(from, b.position);

/**
 * The moment in which an attack happens. A browser that plays with a server calls only launch(): it
 * shows what flies, and the server says who is hurt.
 */
export function strike(zone: Zone, player: Player, done: Strike) {
  const { skill, at, facing, met } = done;
  launch(zone, player.id, done);
  if (skill.heal && !skill.field) heal(zone, player, skill, at);
  if (done.blow === 0) {
    bless(zone, player, skill, at);
    if (skill.calls) callHelpers(zone, player, skill.calls);
    if (skill.orders) orderHelpers(zone, player, skill.orders, done.target);
  }
  if (skill.shot || skill.field) return;
  const inArc = zone.monsters
    .filter(
      ({ id, state, position, definition }) =>
        state !== 'dead' &&
        !met?.includes(id) &&
        isInArc(at, facing, skill.reach, skill.arc, position, definition.radius),
    )
    .sort(byDistance(at));
  if (skill.chain) return chain(zone, player, skill, at, inArc[0]);
  for (const monster of inArc.slice(0, skill.maxTargets)) {
    met?.push(monster.id);
    const ambushed = skill.ambush && (done.hidden || isBehind(monster, at));
    hitMonster(zone, player, monster, skill, at, ambushed ? skill.ambush : 1);
  }
}

/** Is this place where it does not look? */
function isBehind({ position, facing }: Monster, at: Point) {
  const way = directionTo(position, at);
  return way.x * facing.x + way.y * facing.y < -0.35;
}

/** Puts what flies or stays into the zone. */
export function launch(
  zone: Zone,
  playerId: string,
  { skill, at, facing, target }: Omit<Strike, 'hidden' | 'blow'>,
) {
  const { shot, field } = skill;
  if (shot) {
    const middle = Math.atan2(facing.y, facing.x);
    for (let i = 0; i < shot.count; i++) {
      const share = shot.count === 1 ? 0 : i / (shot.count - 1) - 0.5;
      const angle = middle + (share * shot.spread * Math.PI) / 180;
      const way = { x: Math.cos(angle), y: Math.sin(angle) };
      zone.shots.push({ playerId, skill, position: { ...at }, way, left: shot.range, met: [] });
    }
  }
  if (!field) return;
  // A new trap takes the place of the old one
  if (field.waitsMs)
    zone.fields = zone.fields.filter(
      (old) => old.playerId !== playerId || old.skill.id !== skill.id || !old.waiting,
    );
  zone.fields.push({
    ...{ playerId, skill, position: { ...target }, ageMs: 0 },
    ...{ nextMs: field.delayMs, strikesLeft: field.strikes, waiting: field.waitsMs !== undefined },
  });
}

/**
 * Everything that flies or stays goes on. hurts: false in a browser that plays with a server, where it
 * is only shown.
 */
export function stepAttacks(zone: Zone, ms: number, hurts: boolean) {
  const { shots, fields } = zone;
  if (shots.length === 0 && fields.length === 0) return;
  const owners = new Map(zone.players.map((player) => [player.id, player]));
  // Whoever has left the map takes everything along
  zone.shots = shots.filter((shot) => {
    const owner = owners.get(shot.playerId);
    return owner !== undefined && fly(zone, hurts ? owner : null, shot, ms);
  });
  zone.fields = fields.filter((field) => {
    const owner = owners.get(field.playerId);
    return owner !== undefined && goOn(zone, hurts ? owner : null, field, ms);
  });
}

/** Returns false when it is gone. */
function fly(zone: Zone, owner: Player | null, one: Shot, ms: number): boolean {
  const { skill, position, way, met } = one;
  const { shot } = skill;
  if (!shot) return false;
  const far = Math.min(one.left, (shot.speed * ms) / 1000);
  position.x += way.x * far;
  position.y += way.y * far;
  one.left -= far;
  const meets = zone.monsters
    .filter((monster) => !met.includes(monster.id) && near(position, shot.radius)(monster))
    .sort(byDistance(position));
  if (shot.burst !== undefined) {
    if (meets.length === 0 && one.left > 0) return true;
    zone.events.push({
      ...{ type: 'shot-burst', playerId: one.playerId, skillId: skill.id },
      at: { ...position },
    });
    if (owner) hitAround(zone, owner, skill, position, shot.burst);
    return false;
  }
  for (const monster of meets) {
    met.push(monster.id);
    const from = { x: position.x - way.x * 20, y: position.y - way.y * 20 };
    if (owner) hitMonster(zone, owner, monster, skill, from);
    if (met.length >= skill.maxTargets) return false;
  }
  return one.left > 0;
}

function goOn(zone: Zone, owner: Player | null, one: Field, ms: number): boolean {
  const { skill, position } = one;
  const { field } = skill;
  if (!field) return false;
  one.ageMs += ms;
  if (one.waiting) {
    if (one.ageMs < field.delayMs) return true;
    if (!zone.monsters.some(near(position, field.radius * 0.6)))
      return one.ageMs < field.delayMs + (field.waitsMs ?? 0);
    one.waiting = false;
    one.nextMs = 0;
  } else one.nextMs -= ms;
  if (one.nextMs > 0) return true;
  one.nextMs += field.everyMs;
  one.strikesLeft--;
  zone.events.push({
    ...{ type: 'field-struck', playerId: one.playerId, skillId: skill.id },
    ...{ at: { ...position }, first: one.strikesLeft === field.strikes - 1 },
  });
  if (owner) {
    hitAround(zone, owner, skill, position, field.radius);
    if (skill.heal) heal(zone, owner, skill, position);
  }
  return one.strikesLeft > 0;
}

function hitAround(zone: Zone, player: Player, skill: SkillDefinition, at: Point, radius: number) {
  const targets = zone.monsters.filter(near(at, radius)).sort(byDistance(at));
  for (const monster of targets.slice(0, skill.maxTargets))
    hitMonster(zone, player, monster, skill, at);
}

function chain(
  zone: Zone,
  player: Player,
  skill: SkillDefinition,
  at: Point,
  first: Monster | undefined,
) {
  const { jump = 0, keeps = 1 } = skill.chain ?? {};
  const points = [{ ...at }];
  const met = new Set<Monster>();
  let next = first;
  while (next && met.size < skill.maxTargets) {
    const from = points.at(-1) ?? at;
    const place = { ...next.position };
    points.push(place);
    hitMonster(zone, player, next, skill, from, keeps ** met.size);
    met.add(next);
    next = zone.monsters
      .filter((monster) => !met.has(monster) && near(place, jump)(monster))
      .sort(byDistance(place))[0];
  }
  if (points.length > 1)
    zone.events.push({ type: 'chained', playerId: player.id, skillId: skill.id, points });
}

/** Everybody this near gets HP back, also whoever does it. */
function heal(zone: Zone, player: Player, { heal: gift }: SkillDefinition, at: Point) {
  if (!gift) return;
  const { power } = heroStats(zone, player);
  const most = Math.round(power * gift.coefficient * buffShare(player, 'damageDealt'));
  for (const other of zone.players) {
    if (gift.radius === 0 && other !== player) continue;
    if (other.defeatedMs !== null || groundDistance(at, other.position) > gift.radius) continue;
    const amount = Math.min(most, Math.ceil(heroStats(zone, other).maxHp - other.hp));
    if (amount <= 0) continue;
    other.hp += amount;
    if (other.hp > heroStats(zone, other).maxHp) other.hp = heroStats(zone, other).maxHp;
    zone.events.push({ type: 'healed', playerId: other.id, amount, at: { ...other.position } });
  }
}

/** Friends who are near get the buff as well. Whoever gives it has it already. */
function bless(zone: Zone, player: Player, { id, buff }: SkillDefinition, at: Point) {
  if (!buff?.radius) return;
  for (const other of zone.players)
    if (
      other !== player &&
      other.defeatedMs === null &&
      groundDistance(at, other.position) <= buff.radius
    )
      giveBuff(zone, other, id, buff);
}

/** from: the target is pushed away from here. share: of the usual strength. */
function hitMonster(
  zone: Zone,
  player: Player,
  monster: Monster,
  skill: SkillDefinition,
  from: Point,
  share = 1,
) {
  if (skill.coefficient === 0 && !skill.slow && !skill.breaks) return;
  const stats = heroStats(zone, player);
  const { damage, critical } = rollDamage(
    {
      power: stats.power,
      coefficient:
        skill.coefficient * share * buffShare(player, 'damageDealt') * (monster.broken?.share ?? 1),
      defense: monster.definition.stats.defense,
      criticalChance: criticalOf(zone, player),
    },
    zone.random,
  );
  zone.events.push({
    type: 'monster-hit',
    playerId: player.id,
    monsterId: monster.id,
    skillId: skill.id,
    damage,
    critical,
    stunMs: skill.stunMs ?? 0,
    at: { ...monster.position },
  });
  const away = directionTo(from, monster.position);
  const way = away.x === 0 && away.y === 0 ? player.facing : away;
  // Pulled near, it stops before the attacker
  const room = distanceBetween(from, monster.position) - monster.definition.radius - 12;
  const far = Math.max(skill.knockback, -Math.max(0, room));
  const push = { x: way.x * far, y: way.y * far };
  hurtMonster(zone, player, monster, damage, push, skill);
}

/** How far away an attack can be meant to go. null = it needs no aim. */
export function aimRange(skill: SkillDefinition): number | null {
  const { shot, field, leap, chain: jumps, orders, reach } = skill;
  if (leap) return leap.range;
  if (shot) return shot.range;
  if (field) return field.range > 0 ? field.range + field.radius * 0.5 : null;
  if (orders?.range) return orders.range;
  return jumps ? reach : null;
}
/** Whoever holds the stick chooses the way: only what is about there counts. */
const AIM_HALF_ANGLE = Math.PI / 3;

/**
 * Finds what an attack from far away should go for, seen from the hero, or null. The browser asks this
 * for its player, because a thumb cannot point exactly. The rules only take the way it returns.
 */
export function findAim(
  { monsters }: Pick<Zone, 'monsters'>,
  { position, facing }: Pick<Player, 'position' | 'facing'>,
  skill: SkillDefinition,
  wish: Point,
): Point | null {
  const range = aimRange(skill);
  if (range === null) return null;
  const steers = Math.hypot(wish.x, wish.y) > 0.2;
  const target = monsters
    .filter((monster) => {
      if (monster.state === 'dead' || distanceBetween(position, monster.position) > range)
        return false;
      if (!steers) return true;
      const way = directionTo(position, monster.position);
      const cos = (way.x * wish.x + way.y * wish.y) / Math.hypot(wish.x, wish.y);
      return cos >= Math.cos(AIM_HALF_ANGLE);
    })
    .sort(byDistance(position))[0];
  if (!target) return null;
  const [x, y] = [target.position.x - position.x, target.position.y - position.y].map(Math.round);
  // Right under the hero is a place too, and 0, 0 would mean straight ahead
  return x || y ? { x: x ?? 0, y: y ?? 0 } : { x: Math.sign(facing.x) || 1, y: 0 };
}
