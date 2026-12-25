import {
  GRADES,
  type GearDefinition,
  type GearSlot,
  type Grade,
  type GradeTable,
  type OwnedGear,
  type Strength,
  type WornGear,
} from '@aetheria/shared';
import { nextRandom, type Random } from '../random';
import type { Player } from '../world/player';
import type { WorldContent } from '../world/world';

export const isBetter = (grade: Grade, than: Grade | undefined) =>
  than === undefined || GRADES.indexOf(grade) > GRADES.indexOf(than);

/** What a piece adds when it has this grade. */
export function strengthOf(
  { strength }: Pick<GearDefinition, 'strength'>,
  grade: Grade,
  grades: GradeTable,
): Strength | null {
  if (!strength) return null;
  const { share } = grades[grade];
  const more = (value: number) => Math.round(value * share);
  return {
    maxHp: more(strength.maxHp),
    power: more(strength.power),
    defense: more(strength.defense),
    criticalChance: more(strength.criticalChance * 1000) / 1000,
  };
}

const NOTHING: Strength = { maxHp: 0, power: 0, defense: 0, criticalChance: 0 };
type Armed = Pick<Player, 'armed' | 'owned' | 'level'>;

/** All that somebody has put on together. */
function add({ gear, grades }: WorldContent, { armed, owned, level }: Armed): Strength {
  const sum = { ...NOTHING };
  for (const id of Object.values(armed)) {
    const item = gear.find((one) => one.id === id);
    const grade = owned[id];
    const strength = item && grade && item.level <= level && strengthOf(item, grade, grades);
    if (!strength) continue;
    sum.maxHp += strength.maxHp;
    sum.power += strength.power;
    sum.defense += strength.defense;
    sum.criticalChance += strength.criticalChance;
  }
  return sum;
}

/** It is asked for many times in a step, and changes hardly ever. */
const known = new WeakMap<WornGear, { owned: OwnedGear; level: number; strength: Strength }>();
export function gearStrength(content: WorldContent, player: Armed): Strength {
  const before = known.get(player.armed);
  if (before && before.owned === player.owned && before.level === player.level)
    return before.strength;
  const strength = add(content, player);
  known.set(player.armed, { owned: player.owned, level: player.level, strength });
  return strength;
}

/** Makes a piece count that one has. Returns false if that is not possible. */
export function arm({ gear }: Pick<WorldContent, 'gear'>, player: Player, gearId: string): boolean {
  const item = gear.find(({ id }) => id === gearId);
  if (!item?.strength || player.defeatedMs !== null) return false;
  if (!player.owned[gearId] || item.level > player.level) return false;
  player.armed = { ...player.armed, [item.slot]: item.id };
  return true;
}

export function disarm(player: Player, slot: GearSlot): boolean {
  if (player.armed[slot] === undefined || player.defeatedMs !== null) return false;
  player.armed = Object.fromEntries(Object.entries(player.armed).filter(([name]) => name !== slot));
  return true;
}

/** One number to compare pieces with. A point of HP is worth much less than a point of power. */
export const worthOf = ({ maxHp, power, defense, criticalChance }: Strength) =>
  power * 3 + defense * 4.5 + maxHp * 0.35 + criticalChance * 200;

/**
 * For each slot the best piece that one has and may use, if it is better than the one in use. What is
 * just as good is left where it is. Of two that are equal, the one of their own Calling comes first:
 * nobody wants to give up their wand for a sword without a reason.
 */
export function betterGear(
  { gear, grades }: Pick<WorldContent, 'gear' | 'grades'>,
  { armed, owned, level, hero }: Armed & Pick<Player, 'hero'>,
): GearDefinition[] {
  const best = new Map<GearSlot, { item: GearDefinition; worth: number }>();
  const now = new Map<GearSlot, number>();
  for (const item of gear) {
    const grade = owned[item.id];
    if (!grade || item.level > level) continue;
    const strength = strengthOf(item, grade, grades);
    if (!strength) continue;
    const worth = worthOf(strength);
    if (armed[item.slot] === item.id) now.set(item.slot, worth);
    const most = best.get(item.slot)?.worth ?? 0;
    const familiar = hero.startGear[item.slot] === item.id;
    if (worth > most || (worth === most && familiar)) best.set(item.slot, { item, worth });
  }
  return [...best.values()]
    .filter(({ item, worth }) => worth > (now.get(item.slot) ?? 0))
    .map(({ item }) => item);
}

/** Somebody has got a piece. Returns the coins for one that is of no use to them, or null. */
export function giveGear(
  { gear, grades }: Pick<WorldContent, 'gear' | 'grades'>,
  player: Player,
  gearId: string,
  grade: Grade,
): number | null {
  if (isBetter(grade, player.owned[gearId])) {
    player.owned = { ...player.owned, [gearId]: grade };
    return null;
  }
  const coins = grades[grade].coins * (gear.find(({ id }) => id === gearId)?.level ?? 1);
  player.coins += coins;
  return coins;
}

export function rollGrade(grades: GradeTable, random: Random): Grade {
  let left = nextRandom(random);
  for (const grade of GRADES) {
    left -= grades[grade].chance;
    if (left < 0) return grade;
  }
  return 'common';
}
