import { describe, expect, it } from 'vitest';
import { wear } from '../gear';
import { hurtMonster } from '../world/monster';
import { heroStats } from '../world/player';
import { play, press, testWorld, typesOf } from '../world/test-world';
import type { World } from '../world/world';
import { BAG_SIZE, countOf, putInto, takeFrom } from './bag';
import { giveExperience, toNextLevel } from './experience';
import { giveItem } from './items';
import { DROP_LIFE_MS } from './loot';
import { acceptQuest, completeQuest, questOf, questState } from './quests';

const gel = {
  ...{ id: 'gel', name: 'Gel', description: 'x', kind: 'material' as const },
  stack: 3,
};
function defeat(world: World) {
  const [monster] = world.monsters;
  if (!monster) throw new Error('No monster');
  hurtMonster(world, world.player, monster, 999, { x: 0, y: 0 });
  return monster;
}
const quest = (world: World, id: string) => {
  const found = world.content.quests.find((entry) => entry.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe('the bag', () => {
  it('fills open stacks first, and says what did not fit', () => {
    const first = putInto([], gel, 4);
    expect(first).toEqual({
      bag: [
        { itemId: 'gel', count: 3 },
        { itemId: 'gel', count: 1 },
      ],
      left: 0,
    });
    const full = putInto(first.bag, gel, 999);
    expect(countOf(full.bag, 'gel')).toBe(BAG_SIZE * 3);
    expect(full.left).toBe(999 + 4 - BAG_SIZE * 3);
  });

  it('gives all or nothing', () => {
    const { bag } = putInto([], gel, 4);
    expect(takeFrom(bag, 'gel', 5)).toBeNull();
    expect(takeFrom(bag, 'gel', 2)).toEqual([{ itemId: 'gel', count: 2 }]);
  });
});

describe('levels', () => {
  it('goes over several levels, heals, and makes stronger', () => {
    const world = testWorld();
    world.player.hp = 5;
    giveExperience(world, world.player, 60);
    expect(world.player).toMatchObject({ level: 2, experience: 10, hp: 110 });
    expect(heroStats(world, world.player)).toMatchObject({ maxHp: 110, power: 25, defense: 1 });
    expect(toNextLevel(world, world.player)).toBe(100);
    giveExperience(world, world.player, 5000);
    expect(world.player).toMatchObject({ level: 3, experience: 0 });
    giveExperience(world, world.player, 5000); // Nobody grows for ever
    expect(world.player.level).toBe(3);
  });

  it('stay after a defeat', () => {
    const world = testWorld();
    giveExperience(world, world.player, 60);
    world.player.coins = 7;
    Object.assign(world.player, { hp: 0, defeatedMs: 5000 });
    press(world, { respawn: true });
    expect(world.player).toMatchObject({ level: 2, coins: 7, hp: 110, defeatedMs: null });
  });
});

describe('loot', () => {
  it('lies on the ground until somebody walks there', () => {
    const world = testWorld();
    const { position } = defeat(world);
    expect(world.player.experience).toBe(30);
    expect(world.drops.map(({ itemId, count }) => [itemId, count])).toEqual([
      [null, 2],
      ['gel', 1],
    ]);
    play(world, 1);
    expect(world.drops).toHaveLength(2);
    world.player.position = { ...position };
    expect(typesOf(press(world, {})).filter((type) => type === 'loot-taken')).toHaveLength(2);
    expect(world.drops).toHaveLength(0);
    expect(world.player.coins).toBe(2);
    expect(countOf(world.player.bag, 'gel')).toBe(1);
  });

  it('stays there when the bag is full, and is gone after a while', () => {
    const world = testWorld();
    const { position } = defeat(world);
    giveItem(world, world.player, 'gel', 999);
    world.player.position = { ...position };
    play(world, 1);
    expect(world.drops.map(({ itemId }) => itemId)).toEqual(['gel']);
    for (const drop of world.drops) drop.ageMs = DROP_LIFE_MS;
    press(world, {});
    expect(world.drops).toHaveLength(0);
  });
});

it('an item is used up, heals, and cools down', () => {
  const world = testWorld();
  expect(typesOf(press(world, { useItem: 'tea' }))).toEqual(['refused']);
  giveItem(world, world.player, 'tea', 2);
  world.player.hp = 50;
  expect(typesOf(press(world, { useItem: 'tea' }))).toEqual(['item-used']);
  expect(world.player.hp).toBe(80);
  expect(typesOf(press(world, { useItem: 'tea' }))).toEqual(['refused']);
  play(world, 1);
  press(world, { useItem: 'tea' });
  expect(world.player.hp).toBe(100);
  expect(world.player.bag).toEqual([]);
  expect(typesOf(press(world, { useItem: 'gel' }))).toEqual([]);
});

describe('quests', () => {
  it('are offered one after the other, and pay only once', () => {
    const world = testWorld();
    expect(questOf(world, world.player, 'someone')).toMatchObject({
      state: 'available',
      quest: { id: 'hunt' },
    });
    expect(questState(world.player, quest(world, 'trip'))).toBe('locked');
    expect(acceptQuest(world, world.player, 'trip')).toBe(false);
    expect(wear(world, world.player, 'medal')).toBe(false);

    expect(acceptQuest(world, world.player, 'hunt')).toBe(true);
    expect(acceptQuest(world, world.player, 'hunt')).toBe(false);
    expect(completeQuest(world, world.player, 'hunt')).toBe(false);
    press(world, {});
    defeat(world);
    // The defeat happened between two steps here, so the next one tells about it
    expect(typesOf(press(world, {}))).toContain('quest-ready');

    expect(completeQuest(world, world.player, 'hunt')).toBe(true);
    expect(completeQuest(world, world.player, 'hunt')).toBe(false);
    expect(world.player.coins).toBe(5);
    expect(countOf(world.player.bag, 'tea')).toBe(2);
    expect(wear(world, world.player, 'medal')).toBe(true);
    expect(questOf(world, world.player, 'someone')).toMatchObject({
      state: 'available',
      quest: { id: 'trip' },
    });
  });

  it('take what was collected, also when it was in the bag before', () => {
    const world = testWorld();
    world.player.quests.hunt = { completed: true, counts: [1] };
    giveItem(world, world.player, 'gel', 3);
    acceptQuest(world, world.player, 'trip');
    expect(questState(world.player, quest(world, 'trip'))).toBe('accepted');
    world.player.quests.trip = { completed: false, counts: [1, 0] };
    expect(completeQuest(world, world.player, 'trip')).toBe(true);
    expect(countOf(world.player.bag, 'gel')).toBe(1);
  });
});

describe('a portal', () => {
  const door = {
    ...{ id: 'door', x: 100, y: 170, radius: 16, toMapId: 'cave' },
    to: { x: 40, y: 40 },
  };

  it('is closed until its quest is done, and says so once', () => {
    const world = testWorld({ portals: [{ ...door, afterQuest: 'hunt' }] });
    const closed = typesOf(play(world, 0.8, { moveY: 1 }));
    expect(closed.filter((type) => type === 'portal-closed')).toHaveLength(1);
    expect(world.map.id).toBe('test-field');
  });

  it('leads to another map and not at once back again', () => {
    const world = testWorld({ portals: [door] });
    world.player.quests.hunt = { completed: true, counts: [1] };
    acceptQuest(world, world.player, 'trip');
    expect(typesOf(play(world, 0.3, { moveY: 1 }))).toContain('map-entered');
    expect(world.map.id).toBe('cave');
    expect(world.monsters).toHaveLength(0);
    expect(world.player.quests.trip?.counts[0]).toBe(1);
    // Comes out in the middle of the way back, and may stand there
    play(world, 1);
    expect(world.map.id).toBe('cave');
    play(world, 1, { moveX: 1 });
    world.player.position = { x: 40, y: 40 };
    press(world, {});
    expect(world.map.id).toBe('test-field');
  });
});
