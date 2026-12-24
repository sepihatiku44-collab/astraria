import type { ClassDefinition, EnemyDefinition } from '@astraria/shared';

/** Stats of a class at a level: those of level 1, and the growth of each level after it. */
export function statsAt({ stats, growth }: ClassDefinition, level: number) {
  const levels = Math.max(0, level - 1);
  const grown = (key: keyof typeof growth) => stats[key] + Math.round(growth[key] * levels);
  return {
    ...stats,
    maxHp: grown('maxHp'),
    maxMp: grown('maxMp'),
    attack: grown('attack'),
    defense: grown('defense'),
  };
}
export type PlayerStats = ReturnType<typeof statsAt>;

/** Each level makes an enemy this much stronger than at level 1. */
const ENEMY_GROWTH = { maxHp: 0.2, attack: 0.1, defense: 0.1, xp: 0.25 };

export function enemyStatsAt({ stats, xp }: EnemyDefinition, level: number) {
  const grown = (value: number, share: number) => Math.round(value * (1 + share * (level - 1)));
  return {
    maxHp: grown(stats.maxHp, ENEMY_GROWTH.maxHp),
    attack: grown(stats.attack, ENEMY_GROWTH.attack),
    defense: grown(stats.defense, ENEMY_GROWTH.defense),
    xp: grown(xp, ENEMY_GROWTH.xp),
  };
}

/**
 * levelXp[0] is what level 1 needs to become level 2, and so on. The highest level needs nothing
 * more, so its experience stays at 0.
 */
export function addXp(
  { level, xp }: { level: number; xp: number },
  amount: number,
  levelXp: readonly number[],
): { level: number; xp: number } {
  let total = xp + amount;
  let current = level;
  let needed = levelXp[current - 1];
  while (needed !== undefined && total >= needed) {
    total -= needed;
    current++;
    needed = levelXp[current - 1];
  }
  return { level: current, xp: needed === undefined ? 0 : total };
}
