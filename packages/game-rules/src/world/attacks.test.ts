import { describe, expect, it } from 'vitest';
import { findAim, stepAttacks } from './attacks';
import { distanceBetween } from './geometry';
import type { Monster } from './monster';
import { createPlayer, type Player } from './player';
import { play, press, testWorld, typesOf } from './test-world';
import { heroOf, type World } from './world';

const [BALL, TRAP, RAIN, SPARK, MEND] = [1, 2, 3, 4, 5];

/** Somebody who fights from far away looks to the right. Monsters stand still where they are put. */
function archery(...places: (readonly [number, number])[]) {
  const world = testWorld({
    props: [],
    monsterGroups: places.map((_, i) => ({
      ...{ id: `m${i}`, monsterId: 'blob', x: 450, y: 128, count: 1, radius: 1 },
    })),
  });
  const archer = heroOf(world.content, 'archer');
  const make = (id: string) =>
    createPlayer({ id, name: id, look: archer.look }, archer, world.map.spawn, {});
  const player = make('me');
  world.player = player;
  world.players = [player];
  player.facing = { x: 1, y: 0 };
  const { x, y } = player.position;
  world.monsters.forEach((monster, i) => {
    const [dx = 0, dy = 0] = places[i] ?? [];
    monster.position = { x: x + dx, y: y + dy };
    monster.home = { ...monster.position };
    // It can bear a lot, and does not come nearer
    Object.assign(monster, { state: 'stunned', stateMs: 0, stunMs: 60_000, hp: 1000 });
    monster.definition = { ...monster.definition, chaseSpeed: 0, patrolSpeed: 0, aggroRange: 0 };
  });
  return { world, player, monsters: world.monsters, join: (id: string) => joined(world, make(id)) };
}
function joined(world: World, player: Player) {
  world.players.push(player);
  return player;
}
const lost = (monsters: readonly Monster[]) => monsters.map(({ hp }) => 1000 - hp);

describe('a shot', () => {
  it('flies, and hurts the first one it meets only once', () => {
    const { world, monsters } = archery([100, 0], [140, 0]);
    press(world, { attack: true });
    play(world, 0.15);
    expect(world.shots).toHaveLength(1);
    expect(lost(monsters)).toEqual([0, 0]);
    expect(typesOf(play(world, 1)).filter((type) => type === 'monster-hit')).toHaveLength(1);
    expect(lost(monsters)[0]).toBeGreaterThan(0);
    expect(lost(monsters)[1]).toBe(0);
    expect(world.shots).toEqual([]);
  });

  it('ends at its range, and goes where it is meant to go', () => {
    const { world, monsters } = archery([230, 0], [0, -90]);
    press(world, { attack: true });
    play(world, 1.2);
    expect(lost(monsters)).toEqual([0, 0]);
    press(world, { attack: true, aim: { x: 0, y: -90 } });
    play(world, 1);
    expect(lost(monsters)[1]).toBeGreaterThan(0);
  });

  it('that bursts hurts everybody around the place', () => {
    const { world, monsters } = archery([100, 0], [140, 0], [100, 40], [190, 0]);
    press(world, { skillSlot: BALL });
    const events = play(world, 1);
    expect(events.filter(({ type }) => type === 'shot-burst')).toHaveLength(1);
    expect(lost(monsters).map((damage) => damage > 0)).toEqual([true, true, true, false]);
  });

  it('is gone with whoever sent it, and a browser only shows it', () => {
    const { world, player, monsters } = archery([100, 0]);
    press(world, { attack: true });
    play(world, 0.15);
    for (let i = 0; i < 60; i++) stepAttacks(world, 1000 / 60, false);
    expect(lost(monsters)).toEqual([0]);
    expect(world.shots).toEqual([]);
    press(world, { attack: true });
    play(world, 0.3);
    expect(world.shots.length + lost(monsters).length).toBeGreaterThan(0);
    world.players = world.players.filter((one) => one !== player);
    stepAttacks(world, 1000 / 60, true);
    expect(world.shots).toEqual([]);
  });
});

describe('something at a place', () => {
  it('strikes as often as it should, and then ends', () => {
    const { world, monsters } = archery([120, 0], [120, 90]);
    press(world, { skillSlot: RAIN, aim: { x: 120, y: 0 } });
    const strikes = play(world, 2).filter(({ type }) => type === 'field-struck');
    expect(strikes.map((event) => event.type === 'field-struck' && event.first)).toEqual([
      ...[true, false, false, false],
    ]);
    expect(lost(monsters)[0]).toBeGreaterThan(0);
    expect(lost(monsters)[1]).toBe(0);
    expect(world.fields).toEqual([]);
  });

  it('is never further away than allowed, whatever a browser asks for', () => {
    const { world, player } = archery();
    press(world, { skillSlot: RAIN, aim: { x: 5000, y: 0 } });
    play(world, 0.15);
    const [field] = world.fields;
    expect(field && distanceBetween(field.position, player.position)).toBeCloseTo(150, 0);
  });

  it('a trap waits for somebody, holds them, and there is only one', () => {
    const { world, monsters } = archery([100, 0]);
    const [monster] = monsters;
    if (!monster) throw new Error('No monster');
    press(world, { skillSlot: TRAP });
    play(world, 1.5);
    press(world, { skillSlot: TRAP });
    play(world, 0.5);
    expect(world.fields).toHaveLength(1);
    expect(lost(monsters)).toEqual([0]);
    monster.position = { ...world.player.position, x: world.player.position.x + 10 };
    expect(typesOf(play(world, 0.1))).toContain('field-struck');
    expect(monster.slow).toMatchObject({ share: 0 });
    expect(lost(monsters)[0]).toBeGreaterThan(0);
    expect(world.fields).toEqual([]);
    play(world, 2.1);
    expect(monster.slow).toBeNull();
  });

  it('a trap that nobody finds is gone after a time', () => {
    const { world } = archery();
    press(world, { skillSlot: TRAP });
    play(world, 4.8);
    expect(world.fields).toHaveLength(1);
    play(world, 0.6);
    expect(world.fields).toEqual([]);
  });
});

it('who is held does not walk, but can still be hurt', () => {
  const { world, monsters } = archery([60, 0]);
  const [monster] = monsters;
  if (!monster) throw new Error('No monster');
  monster.definition = { ...monster.definition, chaseSpeed: 60, aggroRange: 200 };
  Object.assign(monster, { state: 'chase', stateMs: 0, stunMs: 0 });
  monster.position.x += 40;
  monster.slow = { share: 0, leftMs: 1000 };
  const start = { ...monster.position };
  play(world, 0.8);
  expect(monster.position).toEqual(start);
  play(world, 1.5);
  expect(monster.slow).toBeNull();
  expect(monster.position).not.toEqual(start);
});

it('lightning jumps to the next one, weaker each time, up to its number', () => {
  const { world, monsters } = archery([100, 0], [140, 0], [180, 0], [220, 0]);
  press(world, { skillSlot: SPARK });
  const chained = play(world, 0.3).find(({ type }) => type === 'chained');
  expect(chained?.type === 'chained' && chained.points).toHaveLength(4);
  const [a = 0, b = 0, c = 0, d = 0] = lost(monsters);
  expect(a).toBeGreaterThan(b);
  expect(b).toBeGreaterThan(c);
  expect(c).toBeGreaterThan(0);
  expect(d).toBe(0);
});

it('heals friends who are near, never above full HP, and nobody who is defeated', () => {
  const { world, player, join } = archery();
  const [near, far, down] = [join('near'), join('far'), join('down')];
  far.position.x += 80;
  near.hp = 95;
  far.hp = 10;
  Object.assign(down, { hp: 0, defeatedMs: 0 });
  player.hp = 50;
  press(world, { skillSlot: MEND });
  const events = play(world, 0.2);
  expect([player.hp, near.hp, far.hp, down.hp]).toEqual([70, 100, 10, 0]);
  expect(typesOf(events).filter((type) => type === 'healed')).toHaveLength(2);
});

describe('the help with aiming', () => {
  const { world, player } = archery([-120, 0], [60, 10], [0, 300]);
  const { basicAttack, skills } = player.hero;
  const none = { x: 0, y: 0 };

  it('takes the nearest one that can be reached', () => {
    expect(findAim(world, player, basicAttack, none)).toEqual({ x: 60, y: 10 });
  });
  it('follows the stick', () => {
    expect(findAim(world, player, basicAttack, { x: -1, y: 0 })).toEqual({ x: -120, y: 0 });
    expect(findAim(world, player, basicAttack, { x: 0, y: 1 })).toBeNull();
  });
  it('finds who stands right on top of the hero', () => {
    const close = archery([0, 0], [90, 0]);
    const rain = close.player.hero.skills[RAIN - 1];
    const aim = rain && findAim(close.world, close.player, rain, none);
    expect(aim).toEqual({ x: 1, y: 0 });
    press(close.world, { skillSlot: RAIN, aim: aim ?? null });
    play(close.world, 0.5);
    expect(lost(close.monsters)[0]).toBeGreaterThan(0);
  });
  it('is not for what needs no aim', () => {
    for (const index of [TRAP, MEND]) {
      const skill = skills[index - 1];
      expect(skill && findAim(world, player, skill, none)).toBeNull();
    }
  });
});
