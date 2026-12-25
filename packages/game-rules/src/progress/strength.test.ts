import type { GearDefinition, Strength } from '@aetheria/shared';
import { describe, expect, it } from 'vitest';
import { dropOfFrame, frameOfDrop } from '../net/frames';
import { createRandom } from '../random';
import { heroStats, hurtPlayer } from '../world/player';
import { play, press, testWorld, typesOf } from '../world/test-world';
import { dropLoot } from './loot';
import { arm, disarm, giveGear, gearStrength, rollGrade, strengthOf, betterGear } from './strength';

const strength = (change: Partial<Strength>): Strength => ({
  ...{ maxHp: 0, power: 0, defense: 0, criticalChance: 0 },
  ...change,
});
/** The test world with gear that makes stronger. */
function scene() {
  const world = testWorld();
  const change: Record<string, Partial<GearDefinition>> = {
    sword: { strength: strength({ power: 4 }) },
    axe: { strength: strength({ power: 10, criticalChance: 0.02 }), level: 2 },
    coat: { strength: strength({ maxHp: 20, defense: 3 }) },
    cape: { strength: strength({ maxHp: 8 }) },
  };
  const gear = world.gear.map((item) => ({ ...item, ...change[item.id] }));
  world.content = { ...world.content, gear };
  world.gear = gear;
  const { player } = world;
  player.owned = { sword: 'common', coat: 'common' };
  player.armed = { weapon: 'sword', body: 'coat' };
  const { grades } = world.content;
  return { world, player, grades, stats: () => heroStats(world, player) };
}

describe('the strength of gear', () => {
  it('is not in the first clothes, and comes on top of the hero', () => {
    const { world } = scene();
    const { hero: plain, worn, armed } = testWorld().player;
    expect(worn).not.toEqual({});
    expect(armed).toEqual({});
    expect(heroStats(world, testWorld().player)).toEqual(plain.stats);
    const { player, stats } = scene();
    const { hero } = player;
    expect(stats()).toEqual({
      ...{ maxHp: hero.stats.maxHp + 20, power: hero.stats.power + 4 },
      ...{ defense: hero.stats.defense + 3, criticalChance: hero.stats.criticalChance },
    });
  });

  it('grows with the grade', () => {
    const { grades } = scene();
    const piece = { strength: strength({ power: 10, maxHp: 7, criticalChance: 0.021 }) };
    expect(strengthOf(piece, 'common', grades)).toEqual(piece.strength);
    expect(strengthOf(piece, 'rare', grades)).toEqual(
      strength({ power: 15, maxHp: 11, criticalChance: 0.032 }),
    );
    expect(strengthOf({ strength: null }, 'epic', grades)).toBeNull();
  });

  it('is only for found pieces, from their level on, and not for looks', () => {
    const { world, player, stats } = scene();
    const before = stats();
    expect(arm(world.content, player, 'axe')).toBe(false);
    player.owned = { ...player.owned, axe: 'common', hat: 'common' };
    expect(arm(world.content, player, 'axe')).toBe(false);
    expect(arm(world.content, player, 'hat')).toBe(false);
    expect(arm(world.content, player, 'nothing')).toBe(false);
    expect(stats()).toEqual(before);
    player.level = 2;
    expect(arm(world.content, player, 'axe')).toBe(true);
    expect(player.armed.weapon).toBe('axe');
    // What is seen stays as it was
    expect(player.worn.weapon).toBe('sword');
    expect(gearStrength(world.content, player)).toMatchObject({ power: 10, criticalChance: 0.02 });
    // A better one of the same counts at once
    player.owned = { ...player.owned, axe: 'epic' };
    expect(gearStrength(world.content, player)).toMatchObject({ power: 20 });
  });

  it('taking off armour takes its HP too, and putting it on heals nobody', () => {
    const { world, player, stats } = scene();
    const full = (player.hp = stats().maxHp);
    expect(disarm(player, 'body')).toBe(true);
    expect(disarm(player, 'body')).toBe(false);
    press(world, {});
    expect(player.hp).toBe(full - 20);
    expect(arm(world.content, player, 'coat')).toBe(true);
    press(world, {});
    expect(player.hp).toBe(full - 20);
    hurtPlayer(world, player, 9999);
    expect(disarm(player, 'body')).toBe(false);
    expect(arm(world.content, player, 'sword')).toBe(false);
  });

  it('finds what is better than the gear in use', () => {
    const { world, player } = scene();
    const better = () => betterGear(world.content, player).map(({ id }) => id);
    expect(better()).toEqual([]);
    player.owned = { ...player.owned, axe: 'common', cape: 'rare', hat: 'epic' };
    expect(better()).toEqual(['cape']);
    player.level = 2;
    expect(better()).toEqual(['axe', 'cape']);
    arm(world.content, player, 'axe');
    arm(world.content, player, 'cape');
    expect(better()).toEqual([]);
    disarm(player, 'body');
    expect(better()).toEqual(['coat']);
    // Two that are equal: the one of their own Calling
    player.armed = {};
    player.owned = { sword: 'epic', axe: 'epic' };
    const same = strength({ power: 5 });
    const gear = world.gear.map((item) => ({ ...item, level: 1, strength: same }));
    world.content = { ...world.content, gear };
    expect(better()).toEqual(['sword']);
    player.hero = { ...player.hero, startGear: { weapon: 'axe' } };
    expect(better()).toEqual(['axe']);
  });
});

describe('found gear', () => {
  it('is kept in its best grade, and pays for every other one', () => {
    const { world, player, grades } = scene();
    expect(giveGear(world.content, player, 'axe', 'rare')).toBeNull();
    expect(giveGear(world.content, player, 'axe', 'epic')).toBeNull();
    expect(player.owned.axe).toBe('epic');
    expect(player.coins).toBe(0);
    // The axe is of level 2
    expect(giveGear(world.content, player, 'axe', 'uncommon')).toBe(grades.uncommon.coins * 2);
    expect(player).toMatchObject({ coins: grades.uncommon.coins * 2 });
    expect(player.owned.axe).toBe('epic');
  });

  it('has the grades as often as the table says', () => {
    const { grades } = scene();
    const random = createRandom(7);
    const count: Record<string, number> = {};
    for (let i = 0; i < 20_000; i++) {
      const grade = rollGrade(grades, random);
      count[grade] = (count[grade] ?? 0) + 1;
    }
    for (const [grade, { chance }] of Object.entries(grades))
      expect(Math.abs((count[grade] ?? 0) / 20_000 - chance), grade).toBeLessThan(0.012);
  });

  it('lies on the ground for one player, who gets it once', () => {
    const { world, player } = scene();
    const [monster] = world.monsters;
    if (!monster) throw new Error('No monster');
    const definition = {
      ...{ ...monster.definition, loot: [], coins: { min: 0, max: 0 } },
      gear: [{ chance: 1, pieces: ['axe'] }],
    };
    dropLoot(world, player.id, definition, player.position);
    const [drop] = world.drops;
    if (!drop?.grade) throw new Error('Nothing was dropped');
    expect(drop).toMatchObject({ itemId: 'axe', count: 1, ownerId: player.id });
    expect(dropOfFrame(frameOfDrop(drop), player.id).grade).toBe(drop.grade);
    const events = play(world, 1);
    expect(typesOf(events).filter((type) => type === 'gear-found')).toHaveLength(1);
    expect(player.owned.axe).toBe(drop.grade);
    expect(player.bag).toEqual([]);
    expect(world.drops).toEqual([]);
  });
});
