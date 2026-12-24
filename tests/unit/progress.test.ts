import {
  blockedNames,
  classes,
  hitboxes,
  isKnownLook,
  items,
  mossling,
  originalLook,
  progressContent,
  quests,
  startContent,
  sunleafMeadow,
  swatches,
  thornlingCaptain,
  warrior,
} from '@astraria/content';
import {
  addItem,
  addXp,
  applyActions,
  createSave,
  createWorld,
  enemyStatsAt,
  isNameAllowed,
  isObjectDone,
  itemCount,
  jumpHeight,
  lockedSkillIds,
  NO_INPUT,
  openObjectIds,
  openStep,
  POTION_COOLDOWN_MS,
  setLevel,
  setWantedEnemy,
  statsAt,
  stepWorld,
  targetInReach,
  unlockSkill,
  wantedEnemyId,
  type GameEvent,
  type PlayerInput,
  type World,
} from '@astraria/game-rules';
import {
  characterNameSchema,
  characterSaveSchema,
  itemDefinitionSchema,
  npcDefinitionSchema,
  progressActionSchema,
  questDefinitionSchema,
  type CharacterSave,
  type ProgressAction,
} from '@astraria/shared';
import { describe, expect, it } from 'vitest';

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const HERO = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Lyra',
  classId: 'mage',
  appearance: originalLook,
};
const newSave = () => createSave(HERO, progressContent, NOW);

/** Does one thing after the other, with enough time between them for the enemies to come back. */
function play(save: CharacterSave, ...actions: ProgressAction[]) {
  let at = save.credit.atMs;
  const events = actions.flatMap((action) => {
    at += HOUR;
    const result = applyActions(save, [action], progressContent, at);
    expect(result.refused).toEqual([]);
    save = result.save;
    return result.events;
  });
  return { save, events };
}
const defeat = (groupId = 'field'): ProgressAction => ({ kind: 'defeat', groupId });
const talk: ProgressAction = { kind: 'talk', npcId: 'warden-mira' };
const use = (objectId: string): ProgressAction => ({ kind: 'interact', objectId });

const STARTER_QUEST: ProgressAction[] = [
  talk,
  ...Array.from({ length: 5 }, () => defeat()),
  ...['supplies-1', 'supplies-2', 'supplies-3', 'meadow-waystone'].map(use),
  defeat('thornling-lair'),
  talk,
];

describe('levels', () => {
  it('starts with the numbers of the class and grows with every level', () => {
    for (const hero of classes) {
      expect(statsAt(hero, 1)).toEqual(hero.stats);
      const [low, high] = [statsAt(hero, 9), statsAt(hero, 10)];
      expect(high.maxHp).toBeGreaterThan(low.maxHp);
      expect(high.maxMp).toBeGreaterThan(low.maxMp);
      expect(high.attack).toBeGreaterThan(hero.stats.attack);
    }
  });

  it('counts experience through several levels at once', () => {
    const levelXp = [60, 110, 170];
    expect(addXp({ level: 1, xp: 50 }, 9, levelXp)).toEqual({ level: 1, xp: 59 });
    expect(addXp({ level: 1, xp: 50 }, 10, levelXp)).toEqual({ level: 2, xp: 0 });
    expect(addXp({ level: 1, xp: 0 }, 180, levelXp)).toEqual({ level: 3, xp: 10 });
  });

  it('ends at the highest level', () => {
    expect(addXp({ level: 3, xp: 0 }, 99_999, [60, 110, 170])).toEqual({ level: 4, xp: 0 });
    const top = { ...newSave(), level: progressContent.levelXp.length + 1 };
    expect(top.level).toBe(10);
    const { save, events } = play(top, defeat());
    expect(save).toMatchObject({ level: 10, xp: 0 });
    expect(events).toEqual([]);
  });

  it('needs more for each level', () => {
    const { levelXp } = progressContent;
    levelXp.slice(1).forEach((xp, index) => expect(xp).toBeGreaterThan(levelXp[index] ?? 0));
  });

  it('makes enemies of a higher level stronger, and worth more', () => {
    expect(enemyStatsAt(mossling, 1)).toEqual({ ...mossling.stats, xp: mossling.xp });
    const strong = enemyStatsAt(mossling, 4);
    expect(strong.maxHp).toBeGreaterThan(mossling.stats.maxHp);
    expect(strong.xp).toBeGreaterThan(mossling.xp);
  });
});

describe('a new character', () => {
  it('has the starter items, the first quest and a locked ultimate', () => {
    const save = newSave();
    expect(characterSaveSchema.safeParse(save).error).toBeUndefined();
    expect(save).toMatchObject({ level: 1, xp: 0, spawnId: 'start', version: 1 });
    expect(itemCount(save, 'sunpetal-potion')).toBe(5);
    expect(itemCount(save, 'moondew-potion')).toBe(3);
    expect(openStep(save, progressContent)?.step.goal).toBe('Speak to Warden Mira');
    expect(lockedSkillIds(save, progressContent)).toEqual(['falling-star']);
  });
});

describe('the starter quest', () => {
  it('can be played from the first word to the ultimate', () => {
    const { save, events } = play(newSave(), ...STARTER_QUEST);
    expect(characterSaveSchema.safeParse(save).error).toBeUndefined();
    expect(save.quests).toEqual([
      expect.objectContaining({ questId: 'road-to-asterhaven', status: 'done' }),
    ]);
    expect(openStep(save, progressContent)).toBeNull();
    expect(save.unlockedSkillIds).toEqual(['falling-star']);
    expect(lockedSkillIds(save, progressContent)).toEqual([]);
    expect(save.level).toBeGreaterThanOrEqual(3);
    expect(save.spawnId).toBe('waystone');
    expect(events.filter(({ type }) => type === 'quest-step')).toHaveLength(5);
    expect(events).toContainEqual({ type: 'quest-done', questId: 'road-to-asterhaven' });
    expect(events).toContainEqual({ type: 'skill-unlocked', skillId: 'falling-star' });
  });

  it('gives its reward once', () => {
    const done = play(newSave(), ...STARTER_QUEST).save;
    const { save, events } = play(done, talk);
    expect(events.filter(({ type }) => type !== 'item')).toEqual([]);
    expect(save).toMatchObject({ level: done.level, xp: done.xp });
  });

  it('counts only what the open step asks for', () => {
    const early = applyActions(
      newSave(),
      [use('supplies-1'), use('meadow-waystone'), defeat('thornling-lair')],
      progressContent,
      NOW,
    );
    expect(early.refused.map(({ reason }) => reason)).toEqual(['not-now', 'not-now', 'not-now']);
    expect(early.save.xp).toBe(0);
    // Enemies before the talk give experience, but do not count for the quest
    const { save } = play(newSave(), defeat(), talk, defeat());
    expect(openStep(save, progressContent)).toMatchObject({ done: 1, total: 5 });
  });

  it('counts each crate once', () => {
    const { save } = play(newSave(), ...STARTER_QUEST.slice(0, 7));
    expect(openObjectIds(save, progressContent)).toEqual(['supplies-2', 'supplies-3']);
    expect(isObjectDone(save, progressContent, 'supplies-1')).toBe(true);
    expect(isObjectDone(save, progressContent, 'supplies-2')).toBe(false);
    const again = applyActions(save, [use('supplies-1')], progressContent, NOW);
    expect(again.refused).toEqual([{ index: 0, reason: 'not-now' }]);
    expect(openStep(again.save, progressContent)).toMatchObject({ done: 1, total: 3 });
  });

  it('asks for the captain only while its step is open', () => {
    expect(wantedEnemyId(newSave(), progressContent)).toBeNull();
    const { save } = play(newSave(), ...STARTER_QUEST.slice(0, 10));
    expect(wantedEnemyId(save, progressContent)).toBe('thornling-captain');
  });
});

describe('what the rules refuse', () => {
  it('more defeats than the map has enemies', () => {
    const actions = Array.from({ length: 30 }, () => defeat());
    const { save, refused } = applyActions(newSave(), actions, progressContent, NOW);
    // Two Mosslings live in the field, and a new run brings them back once
    expect(refused).toHaveLength(26);
    expect(refused[0]).toEqual({ index: 4, reason: 'too-fast' });
    expect(save.level).toBe(1);
    // They come back with time, but never more than that
    const later = applyActions(save, actions, progressContent, NOW + 4500);
    expect(later.refused).toHaveLength(29);
    const muchLater = applyActions(save, actions, progressContent, NOW + 100 * HOUR);
    expect(muchLater.refused).toHaveLength(26);
  });

  it('a clock that goes backwards gives nothing', () => {
    const actions = Array.from({ length: 4 }, () => defeat());
    const { save } = applyActions(newSave(), actions, progressContent, NOW);
    expect(applyActions(save, [defeat()], progressContent, NOW - HOUR).refused).toHaveLength(1);
    expect(applyActions(save, [defeat()], progressContent, NOW + 1).refused).toHaveLength(1);
  });

  it('things that do not exist, and potions that are not in the bag', () => {
    const actions: ProgressAction[] = [
      defeat('nowhere'),
      { kind: 'talk', npcId: 'nobody' },
      use('nothing'),
      { kind: 'use-item', itemId: 'gold-bar' },
      { kind: 'checkpoint', spawnId: 'boss-room' },
      { kind: 'checkpoint', spawnId: 'waystone' }, // not awake yet
      ...Array.from({ length: 6 }, () => ({
        ...{ kind: 'use-item' as const, itemId: 'sunpetal-potion' },
      })),
    ];
    const before = newSave();
    const { save, refused } = applyActions(before, actions, progressContent, NOW);
    expect(refused.map(({ reason }) => reason)).toEqual([
      ...['unknown', 'unknown', 'unknown', 'unknown', 'unknown', 'not-now', 'no-item'],
    ]);
    expect(itemCount(save, 'sunpetal-potion')).toBe(0);
    expect(before).toEqual(newSave()); // the old save is not changed
    expect(save.version).toBe(2);
  });

  it('messages that try to say how much they are worth', () => {
    const valid = { kind: 'defeat', groupId: 'field' };
    expect(progressActionSchema.safeParse(valid).success).toBe(true);
    for (const extra of [{ xp: 9999 }, { count: 50 }, { level: 10 }, { items: [] }]) {
      expect(progressActionSchema.safeParse({ ...valid, ...extra }).success).toBe(false);
    }
    expect(progressActionSchema.safeParse({ kind: 'give-xp', amount: 5 }).success).toBe(false);
  });
});

describe('the bag', () => {
  it('fills stacks first, then free slots, and stops when it is full', () => {
    const save = { ...newSave(), items: [] };
    const content = { ...progressContent, bagSlots: 2 };
    expect(addItem(save, content, 'sunpetal-potion', 45)).toBe(45);
    expect(addItem(save, content, 'sunpetal-potion', 20)).toBe(20);
    expect(save.items).toEqual([
      { itemId: 'sunpetal-potion', quantity: 50, slot: 0 },
      { itemId: 'sunpetal-potion', quantity: 15, slot: 1 },
    ]);
    expect(addItem(save, content, 'moondew-potion', 1)).toBe(0);
    expect(addItem(save, content, 'sunpetal-potion', 90)).toBe(35);
  });

  it('is filled up by Mira, but not above what she has', () => {
    const potion: ProgressAction = { kind: 'use-item', itemId: 'sunpetal-potion' };
    const { save, events } = play(newSave(), potion, potion, talk);
    expect(itemCount(save, 'sunpetal-potion')).toBe(5);
    expect(events).toContainEqual({ type: 'item', itemId: 'sunpetal-potion', quantity: 2 });
    expect(itemCount(play(save, talk, talk).save, 'sunpetal-potion')).toBe(5);
  });
});

describe('names', () => {
  it.each(['Lyra', 'Kai7', 'Cassandra', 'Dickens', 'Assyria', 'Mirabel', 'Modena'])(
    'allows %s',
    (name) => {
      expect(characterNameSchema.safeParse(name).success).toBe(true);
      expect(isNameAllowed(name, blockedNames)).toBe(true);
    },
  );
  it.each(['Admin', 'Adm1n', 'xFuckx', 'FuuCk', 'Sh1tty', 'A55', 'AstrariaTeam', 'Mira', 'B4bi'])(
    'refuses %s',
    (name) => expect(isNameAllowed(name, blockedNames)).toBe(false),
  );
  it.each(['', 'Al', '7Kai', 'Kai Lee', 'Kai<b>', 'Zoë', 'A'.repeat(17), 'Kai\n'])(
    'does not take %j as a name',
    (name) => expect(characterNameSchema.safeParse(name).success).toBe(false),
  );
});

describe('content of the story', () => {
  const { map, npcs } = progressContent;
  it('is valid', () => {
    const errors = [
      ...items.map((item) => itemDefinitionSchema.safeParse(item).error),
      ...npcs.map((item) => npcDefinitionSchema.safeParse(item).error),
      ...quests.map((item) => questDefinitionSchema.safeParse(item).error),
    ];
    expect(errors.filter(Boolean)).toEqual([]);
  });

  it('only asks for people, enemies, objects and items that exist', () => {
    const itemIds = items.map(({ id }) => id);
    const objectIds = map.interactables.map(({ id }) => id);
    const placed = map.npcs.map(({ npcId }) => npcId);
    for (const { steps, rewards } of quests) {
      for (const { objective } of steps) {
        if (objective.kind === 'talk') expect(placed).toContain(objective.npcId);
        if (objective.kind === 'defeat') {
          expect(map.enemySpawnGroups.map(({ enemyId }) => enemyId)).toContain(objective.enemyId);
        }
        if (objective.kind === 'interact') {
          for (const id of objective.objectIds) expect(objectIds).toContain(id);
        }
      }
      for (const { itemId } of rewards.items) expect(itemIds).toContain(itemId);
    }
    for (const { restock } of npcs) {
      for (const { itemId } of restock) expect(itemIds).toContain(itemId);
    }
    expect(npcs.map(({ id }) => id).sort()).toEqual([...new Set(placed)].sort());
  });

  it('offers colours that are valid and have different IDs', () => {
    for (const [part, list] of Object.entries(swatches)) {
      expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
      for (const { id, ramp } of list) {
        for (const colour of ramp) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
        expect(ramp).toHaveLength(id === 'original' ? 0 : part === 'eyes' ? 1 : 6);
      }
    }
    expect(isKnownLook(originalLook)).toBe(true);
    expect(isKnownLook({ ...originalLook, hair: 'rainbow' })).toBe(false);
  });

  it('puts every crate on ground that a hero can reach', () => {
    const surfaces = [...map.solids, ...map.oneWayPlatforms];
    for (const { x, y, width, height, id } of map.interactables) {
      const middle = x + width / 2;
      const stands = surfaces.some(
        (box) => box.y === y + height && box.x <= middle && box.x + box.width >= middle,
      );
      expect(stands, id).toBe(true);
    }
    expect(jumpHeight({ definition: warrior })).toBeGreaterThan(48);
  });
});

function run(world: World, seconds: number, input: Partial<PlayerInput> = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    events.push(...stepWorld(world, { ...NO_INPUT, ...input }, 1 / 60));
  }
  return events;
}

describe('a saved character in the world', () => {
  const hero = {
    ...{ level: 5, spawnId: 'waystone' },
    ...{ lockedSkillIds: ['stormfall'], wantedEnemyId: null },
  };

  it('begins at its waystone, with the strength of its level', () => {
    const { player, kit } = createWorld(startContent, 1, hero);
    expect(player.body).toMatchObject({ x: 2608, y: 400 });
    expect(player.hp).toBe(statsAt(warrior, 5).maxHp);
    expect(kit.definition.stats.attack).toBeGreaterThan(warrior.stats.attack);
  });

  it('cannot use a locked ultimate until it is unlocked', () => {
    const world = createWorld(startContent, 1, hero);
    const first = stepWorld(world, { ...NO_INPUT, skillSlot: 2 }, 1 / 60);
    expect(first).toContainEqual(
      expect.objectContaining({ type: 'skill-refused', reason: 'locked' }),
    );
    unlockSkill(world, 'stormfall');
    const second = stepWorld(world, { ...NO_INPUT, skillSlot: 2 }, 1 / 60);
    expect(second).toContainEqual(
      expect.objectContaining({ type: 'attack-started', attackId: 'stormfall' }),
    );
  });

  it('gets new strength and full HP with a level', () => {
    const world = createWorld(startContent, 1, hero);
    world.player.hp = 1;
    setLevel(world, 6);
    expect(world.player.hp).toBe(statsAt(warrior, 6).maxHp);
    expect(world.kit.skills[1]?.locked).toBe(true);
  });

  it('meets the captain only while a quest asks for it', () => {
    const captains = (world: World) =>
      world.enemies.filter(({ definition }) => definition.id === thornlingCaptain.id);
    const world = createWorld(startContent, 1, hero);
    run(world, 1);
    expect(captains(world)).toHaveLength(0);
    setWantedEnemy(world, thornlingCaptain.id);
    run(world, 0.1);
    expect(captains(world)).toHaveLength(1);
    setWantedEnemy(world, thornlingCaptain.id); // asking twice does not bring two
    run(world, 0.1);
    expect(captains(world)).toHaveLength(1);
    const [captain] = captains(world);
    expect(captain?.definition.stats.maxHp).toBe(enemyStatsAt(thornlingCaptain, 5).maxHp);
    if (captain) Object.assign(captain, { hp: 0, state: 'defeated', stateMs: 0 });
    setWantedEnemy(world, null);
    run(world, 25);
    expect(captains(world)).toHaveLength(0);
  });
});

describe('potions', () => {
  const potion = (id: string) => ({ ...NO_INPUT, useItemId: id });
  it('give back a share of the full HP or MP, one after the other', () => {
    const world = createWorld(startContent);
    world.player.hp = 10;
    world.player.mp = 0;
    const first = stepWorld(world, potion('sunpetal-potion'), 1 / 60);
    expect(world.player.hp).toBe(10 + warrior.stats.maxHp * 0.4);
    expect(first).toContainEqual(expect.objectContaining({ type: 'item-used' }));
    const tooSoon = stepWorld(world, potion('moondew-potion'), 1 / 60);
    expect(tooSoon).toContainEqual(
      expect.objectContaining({ type: 'item-refused', reason: 'cooldown' }),
    );
    run(world, POTION_COOLDOWN_MS / 1000);
    const before = world.player.mp;
    stepWorld(world, potion('moondew-potion'), 1 / 60);
    expect(world.player.mp).toBeGreaterThanOrEqual(before + warrior.stats.maxMp * 0.5 - 0.1);
  });

  it('are not wasted on a full hero', () => {
    const world = createWorld(startContent);
    expect(stepWorld(world, potion('sunpetal-potion'), 1 / 60)).toContainEqual(
      expect.objectContaining({ type: 'item-refused', reason: 'full' }),
    );
    expect(world.player.potionMs).toBe(0);
  });
});

it('finds the nearest person or object, and only within reach', () => {
  const at = (x: number, y = 448, usable = true) =>
    targetInReach(sunleafMeadow, { x, y }, () => usable);
  expect(at(240)).toEqual({ kind: 'npc', id: 'warden-mira' });
  expect(at(330)).toBeNull();
  expect(at(262, 380)).toBeNull(); // on a platform above
  expect(at(496, 336)).toEqual({ kind: 'object', id: 'supplies-1' });
  expect(at(496, 336, false)).toBeNull();
});

it('knows where the captain hits', () => {
  expect(hitboxes.map(({ id }) => id)).toContain('thornling-slam');
});
