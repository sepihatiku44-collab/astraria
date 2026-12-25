import { describe, expect, it } from 'vitest';
import { acceptQuest } from '../progress/quests';
import { fromState, toState, wakeUp } from '../progress/save';
import { concerns } from './events';
import { hurtMonster } from './monster';
import { createPlayer, NO_INPUT, type Player } from './player';
import { testWorld, typesOf } from './test-world';
import { arrive, heroOf, stepHero, stepZone, STEPS_PER_SECOND, type Zone } from './world';

const STEP = 1 / STEPS_PER_SECOND;

/** The test field with some players on it. */
function zoneWith(...ids: string[]) {
  const zone: Zone = testWorld();
  const hero = heroOf(zone.content, 'hero');
  zone.players = ids.map((id) =>
    createPlayer({ id, name: id, look: hero.look }, hero, zone.map.spawn, {}),
  );
  const [monster] = zone.monsters;
  if (!monster) throw new Error('No monster');
  return { zone, monster, players: zone.players as [Player, Player, Player] };
}
function run(zone: Zone, seconds: number) {
  const events = [];
  for (let i = 0; i < Math.round(seconds * STEPS_PER_SECOND); i++) {
    zone.events = [];
    for (const player of zone.players) stepHero(zone, player, NO_INPUT, STEP);
    stepZone(zone, STEP);
    events.push(...zone.events);
  }
  return events;
}
const still = { x: 0, y: 0 };

describe('a zone with several players', () => {
  it('shares the EXP by damage, and never pays more than one player would get', () => {
    const { zone, monster, players } = zoneWith('ana', 'ben', 'cai');
    const [ana, ben, cai] = players;
    acceptQuest(zone, ben, 'hunt');
    hurtMonster(zone, ana, monster, 40, still);
    hurtMonster(zone, ben, monster, 500, still);
    expect([ana, ben, cai].map(({ experience }) => experience)).toEqual([20, 10, 0]);
    expect(ben.quests.hunt?.counts).toEqual([1]);
    // It is dead already: a late hit pays nobody
    hurtMonster(zone, cai, monster, 500, still);
    expect(cai.experience).toBe(0);
    expect(typesOf(zone.events).filter((type) => type === 'monster-defeated')).toHaveLength(1);
  });

  it('rolls the loot once, for one of those who helped', () => {
    const { zone, monster, players } = zoneWith('ana', 'ben', 'cai');
    const [ana, ben, cai] = players;
    hurtMonster(zone, ana, monster, 30, still);
    hurtMonster(zone, ben, monster, 30, still);
    expect(zone.drops).toHaveLength(2);
    const owners = new Set(zone.drops.map(({ ownerId }) => ownerId));
    expect(owners.size).toBe(1);
    const owner = owners.has('ana') ? ana : ben;
    const other = owner === ana ? ben : ana;
    cai.position = { ...monster.position };
    other.position = { ...monster.position };
    run(zone, 1);
    expect(zone.drops).toHaveLength(2);
    owner.position = { ...monster.position };
    run(zone, 0.1);
    expect([ana.coins, ben.coins, cai.coins].sort()).toEqual([0, 0, 2]);
  });

  it('a monster goes for who hurts it most, and for another one when they are gone', () => {
    const { zone, monster, players } = zoneWith('ana', 'ben');
    const [ana, ben] = players;
    ana.position = { x: 430, y: 100 };
    ben.position = { x: 470, y: 160 };
    hurtMonster(zone, ana, monster, 5, still);
    expect(monster.targetId).toBe('ana');
    hurtMonster(zone, ben, monster, 9, still);
    expect(monster.targetId).toBe('ben');
    ben.defeatedMs = 0;
    hurtMonster(zone, ana, monster, 1, still);
    expect(monster.targetId).toBe('ana');
  });

  it('what lies there for someone is gone when they leave', () => {
    const { zone, monster, players } = zoneWith('ana');
    hurtMonster(zone, players[0], monster, 500, still);
    zone.players = [];
    run(zone, 0.1);
    expect(zone.drops).toEqual([]);
  });

  it('a step through a portal only says where they belong now', () => {
    const { zone, players } = zoneWith('ana', 'ben');
    const door = { id: 'door', x: 100, y: 170, radius: 16, toMapId: 'cave', to: { x: 40, y: 40 } };
    zone.map = { ...zone.map, portals: [door] };
    const [ana, ben] = players;
    ana.position = { x: 100, y: 170 };
    run(zone, 0.05);
    expect(ana.travel).toEqual({ mapId: 'cave', to: { x: 40, y: 40 } });
    expect(ben.travel).toBeNull();
    expect(zone.map.id).toBe('test-field');
    expect(toState(ana, zone.map.id)).toMatchObject({ mapId: 'cave', x: 40, y: 40 });
    zone.events = [];
    arrive(zone, ana, { x: 40, y: 40 });
    expect(ana).toMatchObject({ travel: null, position: { x: 40, y: 40 } });
    const [event] = zone.events;
    expect(event && [concerns(event, 'ana'), concerns(event, 'ben')]).toEqual([true, false]);
  });
});

describe('a saved player', () => {
  const identity = { id: 'ana', name: 'Ana', look: testWorld().player.look, classId: 'archer' };

  it('comes back as they were', () => {
    const world = testWorld();
    Object.assign(world.player, { level: 2, experience: 7, coins: 9, hp: 33 });
    world.player.position = { x: 140, y: 60 };
    world.player.bag = [{ itemId: 'gel', count: 2 }];
    acceptQuest(world, world.player, 'hunt');
    const state = toState(world.player, world.map.id);
    const { player, mapId } = fromState(world.content, identity, state);
    wakeUp(world, player);
    expect(mapId).toBe('test-field');
    expect(player.hero.id).toBe('archer');
    expect(toState(player, mapId)).toEqual(state);
    // A copy, so later changes do not reach what was saved
    player.quests.hunt?.counts.push(5);
    expect(state.quests.hunt?.counts).toEqual([0]);
  });

  it('loses only what the game does not have any more', () => {
    const world = testWorld();
    const state = {
      ...toState(world.player, 'gone'),
      ...{
        worn: { weapon: 'sword', body: 'lost' },
        owned: { medal: 'epic' as const, lost: 'rare' as const },
        level: 99,
      },
      bag: [{ itemId: 'lost', count: 1 }],
      ...{ x: 5000, y: 5000 },
    };
    const { player, mapId } = fromState(world.content, identity, state);
    wakeUp(world, player);
    expect(mapId).toBe('test-field');
    expect(player).toMatchObject({
      worn: { weapon: 'sword' },
      owned: { medal: 'epic' },
      bag: [],
    });
    expect(player).toMatchObject({ level: 3, position: world.map.spawn });
  });
});
