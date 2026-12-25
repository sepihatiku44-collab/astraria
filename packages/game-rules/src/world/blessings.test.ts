import type { ClassDefinition } from '@aetheria/shared';
import { describe, expect, it } from 'vitest';
import { applyMonsterFrame, frameOfMonster } from '../net/frames';
import { lost, play, press, standoff } from './test-world';

/** The first skill of the test hero, changed. */
function withSkill(
  change: Partial<ClassDefinition['basicAttack']>,
  ...places: (readonly [number, number])[]
) {
  const scene = standoff('hero', ...places);
  const { hero } = scene.player;
  const [first, ...rest] = hero.skills;
  if (!first) throw new Error('No skill');
  scene.player.hero = { ...hero, skills: [{ ...first, ...change }, ...rest] };
  return scene;
}
const buff = { durationMs: 2000, damageTaken: 0.5, damageDealt: 1, healing: 0 };

describe('a buff that friends share', () => {
  it('goes to everybody near, once, and to nobody far away or defeated', () => {
    const { world, player, join } = withSkill({ buff: { ...buff, radius: 100 } });
    const [near, far, fallen] = [join('near'), join('far'), join('fallen')];
    near.position.x += 60;
    far.position.x += 200;
    fallen.defeatedMs = 0;
    press(world, { skillSlot: 1 });
    const events = play(world, 0.5);
    expect([player, near, far, fallen].map(({ buffs }) => buffs.length)).toEqual([1, 1, 0, 0]);
    expect(events.filter(({ type }) => type === 'buff-started')).toHaveLength(2);
    // Only whoever plays here gets older in this small world
    world.player = near;
    play(world, 2);
    expect(near.buffs).toEqual([]);
  });

  it('stays with its user when it has no radius', () => {
    const { world, player, join } = withSkill({ buff });
    const near = join('near');
    press(world, { skillSlot: 1 });
    play(world, 0.5);
    expect([player.buffs.length, near.buffs.length]).toEqual([1, 0]);
  });
});

it('healing without a radius is only for its user, even when friends stand at the same place', () => {
  const { world, player, join } = withSkill({ heal: { coefficient: 1, radius: 0 } });
  const near = join('near');
  Object.assign(player, { hp: 50 });
  Object.assign(near, { hp: 50 });
  press(world, { skillSlot: 1 });
  play(world, 0.5);
  expect([player.hp, near.hp]).toEqual([70, 50]);
});

describe('an open guard', () => {
  const breaks = { share: 2, durationMs: 1000 };

  it('makes the hits of everybody stronger, but not the one that opened it, until it closes', () => {
    const { world, monsters, player, join } = withSkill({ coefficient: 1, breaks }, [30, 0]);
    const friend = join('friend');
    const harm = () => {
      const before = lost(monsters)[0] ?? 0;
      return () => (lost(monsters)[0] ?? 0) - before;
    };
    const opening = harm();
    press(world, { skillSlot: 1 });
    play(world, 0.45);
    // 20 power, and a tenth more or less by chance
    expect(opening()).toBeGreaterThan(16);
    expect(opening()).toBeLessThan(24);
    world.player = friend;
    friend.facing = { x: 1, y: 0 };
    const open = harm();
    press(world, { attack: true });
    play(world, 0.35);
    expect(open()).toBeGreaterThan(33);
    play(world, 1);
    expect(monsters[0]?.broken).toBeNull();
    const closed = harm();
    press(world, { attack: true });
    play(world, 0.35);
    expect(closed()).toBeLessThan(24);
    expect(player.hp).toBe(100);
  });

  it('is seen by other browsers', () => {
    const { monsters } = withSkill({}, [30, 0], [60, 0]);
    const [one, other] = monsters;
    if (!one || !other) throw new Error('No monster');
    one.broken = { share: 1.3, leftMs: 500 };
    applyMonsterFrame(other, frameOfMonster(one));
    expect(other.broken).not.toBeNull();
    expect(other.stateMs).toBe(Math.round(one.stateMs));
    one.broken = null;
    applyMonsterFrame(other, frameOfMonster(one));
    expect(other.broken).toBeNull();
  });
});
