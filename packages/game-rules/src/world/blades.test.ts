import { describe, expect, it } from 'vitest';
import type { GameEvent } from './events';
import { isHidden, tempoOf } from './player';
import { blob, lost, play, press, standoff } from './test-world';

const [FLURRY, SKIM, BEHIND, VEIL, REEL] = [1, 2, 3, 4, 5];
const blows = (events: GameEvent[]) =>
  events.flatMap((event) => (event.type === 'attack-struck' ? [event.blow] : []));
const hits = (events: GameEvent[]) =>
  events.flatMap((event) => (event.type === 'monster-hit' ? [event] : []));

describe('an attack of several blows', () => {
  it('strikes again and again, each time everybody near', () => {
    const { world } = standoff('fencer', [30, 0], [-30, 0], [150, 0]);
    press(world, { skillSlot: FLURRY });
    const events = play(world, 1);
    expect(blows(events)).toEqual([0, 1, 2, 3]);
    expect(hits(events)).toHaveLength(8);
    expect(world.player.attack).toBeNull();
  });

  it('can go forward and meet everybody on its way only once', () => {
    const { world, player } = standoff('fencer', [30, 0], [90, 0], [220, 0]);
    const from = player.position.x;
    press(world, { skillSlot: SKIM });
    const events = play(world, 1);
    expect(player.position.x - from).toBeCloseTo(100, 0);
    expect(hits(events).map(({ monsterId }) => monsterId)).toHaveLength(2);
  });

  it('ends when they dash away', () => {
    const { world } = standoff('fencer', [30, 0]);
    press(world, { skillSlot: FLURRY });
    const before = blows(play(world, 0.15));
    press(world, { dash: true });
    expect([before, blows(play(world, 1))]).toEqual([[0], []]);
  });
});

describe('a leap', () => {
  it('ends behind the target, looks at it, and hurts more from there', () => {
    const { world, player, monsters } = standoff('fencer', [100, 0]);
    const from = player.position.x;
    press(world, { skillSlot: BEHIND, aim: { x: 100, y: 0 } });
    const [first] = monsters;
    if (!first) throw new Error('No monster');
    first.facing = { x: -1, y: 0 };
    const [hit] = hits(play(world, 0.5));
    expect(player.position.x - from).toBeCloseTo(120, 0);
    expect(player.facing.x).toBeLessThan(0);
    // 20 power, and a tenth more or less by chance
    expect(hit?.damage).toBeGreaterThan(30);
  });

  it('is never longer than allowed, and goes through no wall', () => {
    const { world, player } = standoff('fencer');
    const from = { ...player.position };
    press(world, { skillSlot: BEHIND, aim: { x: 0, y: 9000 } });
    play(world, 0.5);
    // The water begins at 256
    expect(player.position.y).toBeLessThan(256);
    expect(player.position.y).toBeGreaterThan(from.y + 60);
    play(world, 1);
    const { x } = player.position;
    press(world, { skillSlot: BEHIND, aim: { x: 9000, y: 0 } });
    play(world, 0.5);
    expect(player.position.x - x).toBeLessThanOrEqual(171);
  });
});

describe('a blow from behind', () => {
  it.each([
    ['its back', 1, 40],
    ['its face', -1, 20],
  ])('at %s', (_, look, about) => {
    const { world, monsters } = standoff('fencer', [30, 0]);
    for (const monster of monsters) monster.facing = { x: look, y: 0 };
    press(world, { attack: true });
    play(world, 0.3);
    expect((lost(monsters)[0] ?? 0) / about).toBeGreaterThan(0.85);
    expect((lost(monsters)[0] ?? 0) / about).toBeLessThan(1.15);
  });
});

describe('somebody hidden', () => {
  it('is not seen by a monster, until their next blow', () => {
    const { world, player, monsters } = standoff('fencer', [30, 0]);
    press(world, { skillSlot: VEIL });
    play(world, 0.3);
    expect(isHidden(player)).toBe(true);
    const [monster] = monsters;
    if (!monster) throw new Error('No monster');
    monster.definition = blob;
    Object.assign(monster, { state: 'idle', stunMs: 0, restMs: 60_000 });
    play(world, 0.5);
    expect(monster.state).toBe('idle');
    monster.facing = { x: -1, y: 0 };
    press(world, { attack: true });
    const events = play(world, 0.2);
    // Also from the front: nobody saw it coming
    expect(hits(events)[0]?.damage).toBeGreaterThan(30);
    expect(events.map(({ type }) => type)).toContain('buff-ended');
    expect(isHidden(player)).toBe(false);
    play(world, 0.3);
    expect(monster.targetId).toBe(player.id);
  });

  it('leaves the monster to whoever else fights it', () => {
    const { world, player, monsters, join } = standoff('fencer', [80, 0]);
    const friend = join('friend');
    const [monster] = monsters;
    if (!monster) throw new Error('No monster');
    monster.definition = { ...blob, chaseSpeed: 0 };
    Object.assign(monster, { state: 'chase', targetId: player.id, harm: { me: 9, friend: 5 } });
    press(world, { skillSlot: VEIL });
    play(world, 0.15);
    expect(monster.targetId).toBe(friend.id);
    expect(monster.state).not.toBe('return');
  });

  it('alone, sends it home', () => {
    const { world, player, monsters } = standoff('fencer', [80, 0]);
    const [monster] = monsters;
    if (!monster) throw new Error('No monster');
    Object.assign(monster, { state: 'chase', targetId: player.id, harm: { me: 9 } });
    press(world, { skillSlot: VEIL });
    play(world, 0.15);
    expect(monster.targetId).toBeNull();
  });
});

describe('what a buff can do besides', () => {
  it('makes attacks and feet faster, and every hit critical', () => {
    const { world, player } = standoff('fencer', [30, 0]);
    const walked = () => {
      const { y } = player.position;
      play(world, 0.3, { moveY: -1 });
      return y - player.position.y;
    };
    const usual = walked();
    press(world, { skillSlot: VEIL });
    play(world, 0.25);
    expect(tempoOf(player)).toBe(2);
    expect(walked() / usual).toBeCloseTo(1.5, 1);
    press(world, { skillSlot: FLURRY });
    // 600 ms, twice as fast. The first blow ends the buff, so only the start is quicker
    expect(blows(play(world, 0.05))).toEqual([0]);
    expect(player.buffs).toEqual([]);
    expect(tempoOf(player)).toBe(1);
  });
});

describe('a pull', () => {
  it('brings everybody near, but never past the hero', () => {
    const { world, player, monsters } = standoff('fencer', [80, 0], [-30, 0]);
    press(world, { skillSlot: REEL });
    play(world, 1);
    const [far, close] = monsters.map(({ position }) => position.x - player.position.x);
    expect(far).toBeLessThan(40);
    expect(far).toBeGreaterThan(8);
    expect(close).toBeLessThan(-8);
    expect(close).toBeGreaterThanOrEqual(-30);
  });
});
