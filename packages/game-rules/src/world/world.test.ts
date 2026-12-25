import { describe, expect, it } from 'vitest';
import { isBlocked } from './collision';
import { npcInReach } from './interaction';
import { hurtPlayer } from './player';
import { blob, play, press, testWorld, typesOf } from './test-world';
import type { World } from './world';

const firstMonster = (world: World) => {
  const monster = world.monsters[0];
  if (!monster) throw new Error('The test world has no monster');
  return monster;
};
/** Puts the monster next to the hero, who looks at it. */
const face = (world: World, distance: number) => {
  const monster = firstMonster(world);
  const { position } = world.player;
  world.player.facing = { x: 1, y: 0 };
  monster.position = { x: position.x + distance, y: position.y };
  monster.home = { ...monster.position };
  return monster;
};

describe('walking', () => {
  it('covers the same way in every direction', () => {
    const ways = [
      { moveX: 1, moveY: 0 },
      { moveX: 0, moveY: -1 },
      { moveX: 1, moveY: -1 },
    ].map((input) => {
      const world = testWorld({ props: [] });
      const { spawn } = world.map;
      play(world, 0.5, input);
      return Math.hypot(world.player.position.x - spawn.x, world.player.position.y - spawn.y);
    });
    for (const way of ways) expect(way).toBeCloseTo(50, 0);
  });

  it('stops at a pole, and slides along the shore', () => {
    const world = testWorld();
    play(world, 3, { moveX: 1 });
    expect(world.player.position.x).toBeGreaterThan(185);
    expect(world.player.position.x).toBeLessThanOrEqual(188);
    play(world, 3, { moveX: 1, moveY: 1 });
    expect(world.player.position.y).toBeLessThan(256);
    expect(world.player.position.x).toBeGreaterThan(300);
  });

  it('never leaves the map or gets into something solid, whatever the input is', () => {
    const world = testWorld();
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      play(world, 0.1, {
        moveX: random() * 4 - 2,
        moveY: random() * 4 - 2,
        attack: random() > 0.8,
      });
      expect(isBlocked(world.obstacles, world.player.position, world.player.hero.radius)).toBe(
        false,
      );
    }
  });

  it('ignores numbers that are none', () => {
    const world = testWorld();
    play(world, 0.2, { moveX: NaN, moveY: Infinity });
    expect(world.player.position).toEqual(world.map.spawn);
  });
});

describe('attacks', () => {
  it('hits after the startup, only what is in front', () => {
    const world = testWorld();
    const monster = face(world, 30);
    expect(typesOf(press(world, { attack: true }))).toContain('attack-started');
    expect(typesOf(play(world, 0.05))).not.toContain('monster-hit');
    expect(typesOf(play(world, 0.06))).toContain('monster-hit');
    expect(monster.hp).toBeLessThan(60);

    const other = testWorld();
    face(other, -30);
    press(other, { attack: true });
    expect(typesOf(play(other, 0.3))).not.toContain('monster-hit');
  });

  it('goes on while the button is held, but not faster than the attack', () => {
    const events = play(testWorld(), 1.55, { attack: true });
    expect(typesOf(events).filter((type) => type === 'attack-started')).toHaveLength(6);
  });

  it('a skill has a cooldown, and says so', () => {
    const world = testWorld();
    expect(typesOf(press(world, { skillSlot: 1 }))).toContain('attack-started');
    play(world, 0.6);
    expect(typesOf(press(world, { skillSlot: 1 }))).toEqual(['refused']);
    play(world, 1.5);
    expect(typesOf(press(world, { skillSlot: 1 }))).toContain('attack-started');
  });

  it('a skill that was pressed during an attack comes next, also while attack is held', () => {
    const world = testWorld();
    play(world, 0.15, { attack: true });
    press(world, { attack: true, skillSlot: 1 });
    const started = play(world, 0.3, { attack: true }).filter(
      (event) => event.type === 'attack-started',
    );
    expect(started).toMatchObject([{ skillId: 'wave' }]);
  });

  it('ignores a place on the hotbar without a skill', () =>
    expect(press(testWorld(), { skillSlot: 6 })).toEqual([]));
});

describe('a monster', () => {
  it('stays near its home and in the free while nobody is there', () => {
    const world = testWorld();
    const monster = firstMonster(world);
    for (let i = 0; i < 60; i++) {
      play(world, 0.5);
      expect(Math.hypot(monster.position.x - 450, monster.position.y - 128)).toBeLessThan(60);
      expect(isBlocked(world.obstacles, monster.position, blob.radius)).toBe(false);
    }
  });

  it('warns before it leaps, and hurts who stays', () => {
    const world = testWorld();
    face(world, 60);
    const events = typesOf(play(world, 1.4));
    expect(events).toEqual(['monster-alerted', 'monster-struck', 'monster-landed', 'player-hit']);
    expect(world.player.hp).toBeLessThan(100);
  });

  it('misses who walks out of the marked place', () => {
    const world = testWorld();
    face(world, 60);
    const monster = firstMonster(world);
    while (monster.state !== 'windup') play(world, 1 / 60);
    const events = typesOf(play(world, 0.75, { moveY: -1 }));
    expect(events).toContain('monster-landed');
    expect(events).not.toContain('player-hit');
  });

  it('gives up far from its home and heals', () => {
    const world = testWorld({ props: [] });
    const monster = firstMonster(world);
    monster.hp = 10;
    monster.state = 'chase';
    world.player.position = { x: 60, y: 200 };
    play(world, 12);
    expect(monster.hp).toBe(60);
    expect(Math.abs(monster.position.x - 450)).toBeLessThan(60);
  });

  it('is defeated once, and comes back at its home', () => {
    const world = testWorld();
    const monster = face(world, 30);
    monster.home = { x: 450, y: 128 };
    press(world, { skillSlot: 1 });
    const events = typesOf(play(world, 1));
    expect(events.filter((type) => type === 'monster-defeated')).toHaveLength(1);
    expect(monster.state).toBe('dead');
    const back = play(world, 3).find(({ type }) => type === 'monster-returned');
    expect(back).toMatchObject({ at: { x: 450, y: 128 } });
    expect(monster.hp).toBe(60);
  });
});

describe('a buff', () => {
  const guard = { skillSlot: 2 };

  it('begins when the skill lands, ends by itself, and hits nobody', () => {
    const world = testWorld();
    face(world, 12);
    press(world, guard);
    expect(world.player.buffs).toEqual([]);
    const events = typesOf(play(world, 2.3));
    expect(events).toContain('buff-started');
    expect(events).toContain('buff-ended');
    expect(events).not.toContain('monster-hit');
    expect(world.player.buffs).toEqual([]);
  });

  it('takes its share off the damage', () => {
    const damageOf = (guarded: boolean) => {
      const world = testWorld();
      if (guarded) press(world, guard);
      play(world, 0.3);
      hurtPlayer(world, world.player, 41);
      return 100 - world.player.hp;
    };
    expect([damageOf(false), damageOf(true)]).toEqual([41, 20]);
  });

  it('is renewed, never doubled, and is lost with a defeat', () => {
    const world = testWorld();
    press(world, guard);
    play(world, 1.1);
    press(world, guard);
    play(world, 0.3);
    expect(world.player.buffs).toHaveLength(1);
    expect(world.player.buffs[0]?.leftMs).toBeGreaterThan(1700);
    hurtPlayer(world, world.player, 1000);
    expect(world.player.buffs).toEqual([]);
  });
});

it('a charge hits on its whole way, but nobody who stands beside it', () => {
  for (const [beside, hp] of [
    [0, 40],
    [60, 100],
  ] as const) {
    const world = testWorld({ props: [] });
    const monster = face(world, 48);
    const { attack } = monster.definition;
    monster.definition = {
      ...monster.definition,
      attack: { ...attack, kind: 'charge', overrun: 60 },
    };
    const start = monster.position.x;
    play(world, 0.7);
    expect(monster.state).toBe('windup');
    world.player.position.y += beside;
    play(world, 0.8);
    expect(world.player.hp).toBeGreaterThanOrEqual(hp - 5);
    expect(world.player.hp).toBeLessThanOrEqual(hp + 5);
    expect(start - monster.position.x).toBeGreaterThan(80);
  }
});

describe('a stun', () => {
  it('stops a monster for its full time, also when smaller hits follow', () => {
    const world = testWorld();
    const monster = face(world, 30);
    press(world, { skillSlot: 3 });
    play(world, 0.4);
    expect(monster.state).toBe('stunned');
    play(world, 0.4, { attack: true });
    play(world, 0.6);
    expect(monster.state).toBe('stunned');
    play(world, 0.7);
    expect(monster.state).not.toBe('stunned');
  });
});

it('a buff can make hits stronger and heal, but never above full HP', () => {
  const world = testWorld();
  const monster = face(world, 30);
  monster.hp = 1000;
  world.player.hp = 50;
  press(world, { skillSlot: 4 });
  play(world, 0.25);
  const hit = play(world, 0.2, { attack: true }).find((event) => event.type === 'monster-hit');
  expect(hit?.type === 'monster-hit' && hit.damage).toBeGreaterThan(35);
  monster.position = { x: 500, y: 200 };
  play(world, 2);
  expect(world.player.hp).toBeCloseTo(60, 0);
  world.player.hp = 99;
  press(world, { skillSlot: 4 });
  play(world, 2);
  expect(world.player.hp).toBe(100);
});

describe('a dash', () => {
  const dash = { dash: true };

  it('goes a fixed way where the stick points, or ahead, and then cools down', () => {
    const world = testWorld({ props: [] });
    const { spawn } = world.map;
    expect(typesOf(press(world, { ...dash, moveX: 1 }))).toEqual(['dashed']);
    play(world, 0.3);
    expect(world.player.position.x - spawn.x).toBeCloseTo(60, 0);
    expect(typesOf(press(world, dash))).toEqual(['refused']);
    play(world, 1);
    press(world, dash);
    play(world, 0.3);
    expect(world.player.position.x - spawn.x).toBeCloseTo(120, 0);
  });

  it('breaks off an attack, and nothing can hit during it', () => {
    const world = testWorld();
    const monster = face(world, 30);
    press(world, { skillSlot: 1 });
    press(world, { ...dash, moveY: -1 });
    hurtPlayer(world, world.player, 50);
    expect(world.player.hp).toBe(100);
    play(world, 0.3);
    expect(monster.hp).toBe(60);
    hurtPlayer(world, world.player, 50);
    expect(world.player.hp).toBe(50);
  });

  it('does not go through walls', () => {
    const world = testWorld();
    world.player.position = { x: 180, y: 128 };
    press(world, { ...dash, moveX: 1 });
    play(world, 0.3);
    expect(world.player.position.x).toBeLessThanOrEqual(188);
  });
});

describe('defeat', () => {
  it('stops the player until they get up at the start', () => {
    const world = testWorld();
    face(world, 40);
    world.player.hp = 1;
    expect(typesOf(play(world, 1.5))).toContain('player-defeated');
    const { x } = world.player.position;
    play(world, 0.1, { moveX: 1, respawn: true });
    expect(world.player.position.x).toBe(x);
    play(world, 1.5);
    expect(typesOf(press(world, { respawn: true }))).toContain('player-respawned');
    expect(world.player).toMatchObject({ hp: 100, position: world.map.spawn });
  });

  it('gives a moment of safety after every hit', () => {
    const world = testWorld();
    face(world, 40);
    const hits = typesOf(play(world, 4)).filter((type) => type === 'player-hit');
    expect(hits.length).toBeLessThanOrEqual(3);
  });
});

it('the same seed and input give the same world, another seed another one', () => {
  const run = (seed: number) => {
    const world = testWorld({}, seed);
    play(world, 4);
    face(world, 30);
    play(world, 6, { attack: true, moveX: 0.3 });
    return JSON.stringify([world.player, world.monsters]);
  };
  expect(run(5)).toBe(run(5));
  expect(run(5)).not.toBe(run(6));
});

it('finds the person that is near enough to talk to', () => {
  const { map } = testWorld();
  expect(npcInReach(map, { x: 70, y: 80 })?.npcId).toBe('someone');
  expect(npcInReach(map, { x: 200, y: 80 })).toBeNull();
});
