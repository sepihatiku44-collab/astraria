import {
  classes,
  cleave,
  mossling,
  skills,
  startContent,
  sunleafMeadow,
  warrior,
} from '@astraria/content';
import {
  canRespawn,
  createWorld,
  jumpHeight,
  NO_INPUT,
  stepWorld,
  type GameEvent,
  type PlayerInput,
  type World,
  type WorldContent,
} from '@astraria/game-rules';
import type { ClassDefinition, EnemyDefinition, MapDefinition } from '@astraria/shared';
import { describe, expect, it } from 'vitest';

// Plays the real content without a browser. Small bots press the buttons.

const content: WorldContent = startContent;
const GROUND = 448;

const dummies = {
  ...{ id: 'dummy', enemyId: 'mossling', maxAlive: 1, respawnMs: 3000, level: 1, onDemand: false },
  ...{ x: 210, y: 400, width: 100, height: 48 },
};

/** A flat field with one enemy, 60 pixels in front of the player. */
function arena(
  enemy: Partial<EnemyDefinition> = {},
  map: Partial<MapDefinition> = {},
  seed = 1,
  playerClass: ClassDefinition = warrior,
): World {
  return createWorld(
    {
      ...content,
      playerClass,
      enemies: [{ ...mossling, ...enemy }],
      map: {
        ...sunleafMeadow,
        width: 800,
        solids: [{ x: 0, y: GROUND, width: 800, height: 64 }],
        oneWayPlatforms: [],
        safeZones: [],
        spawnPoints: [{ id: 'start', x: 200, y: GROUND }],
        enemySpawnGroups: [dummies],
        ...map,
      },
    },
    seed,
  );
}

type Bot = (world: World, step: number) => Partial<PlayerInput>;

function play(world: World, seconds: number, bot: Bot, rate = 60): GameEvent[] {
  const events: GameEvent[] = [];
  for (let step = 0; step < seconds * rate; step++) {
    events.push(...stepWorld(world, { ...NO_INPUT, ...bot(world, step) }, 1 / rate));
  }
  return events;
}

const wait: Bot = () => ({});
const mash: Bot = (_world, step) => ({ attack: step % 8 === 0 });
const ofType = <T extends GameEvent['type']>(events: GameEvent[], type: T) =>
  events.filter((event): event is Extract<GameEvent, { type: T }> => event.type === type);
const hitsOn = (events: GameEvent[], target: 'player' | 'enemy') =>
  ofType(events, 'hit').filter(({ targetId }) => (targetId === 'player') === (target === 'player'));

/** Walks to the nearest enemy and attacks it. */
const fighter: Bot = ({ player, enemies }, step) => {
  const alive = enemies.filter(({ state }) => state !== 'defeated');
  const distance = (x: number) => Math.abs(x - player.body.x);
  const [target] = alive.sort((a, b) => distance(a.body.x) - distance(b.body.x));
  if (!target) return {};
  const moveX = target.body.x < player.body.x ? -1 : 1;
  const inReach = distance(target.body.x) < 40;
  return {
    moveX: inReach && player.facing === moveX ? 0 : moveX,
    attack: inReach && step % 6 === 0,
  };
};

describe('movement', () => {
  it('runs, stops, and turns around', () => {
    const world = arena({}, { enemySpawnGroups: [] });
    play(world, 1, () => ({ moveX: 1 }));
    expect(world.player.body.x).toBeGreaterThan(300);
    expect(world.player.facing).toBe(1);
    play(world, 0.3, wait);
    expect(world.player.body.vx).toBe(0);
    play(world, 0.1, () => ({ moveX: -1 }));
    expect(world.player.facing).toBe(-1);
  });

  it('jumps higher when the button is held', () => {
    const highest = (holdSteps: number) => {
      const world = arena({}, { enemySpawnGroups: [] });
      let top = GROUND;
      play(world, 1.2, ({ player }, step) => {
        top = Math.min(top, player.body.y);
        return { jump: step === 0, jumpHeld: step < holdSteps };
      });
      return GROUND - top;
    };
    expect(highest(60)).toBeCloseTo(jumpHeight({ definition: warrior }), 0);
    expect(highest(4)).toBeLessThan(highest(60) * 0.75);
    expect(highest(1)).toBeGreaterThan(36); // the quickest tap still clears a step of two tiles
  });

  it('jumps a second time in the air, but not a third time', () => {
    const world = arena({}, { enemySpawnGroups: [] });
    let highest = GROUND;
    // Presses again and again until the player is back on the ground
    const events = play(world, 1.2, ({ player }, step) => {
      highest = Math.min(highest, player.body.y);
      return { jump: step % 20 === 0 && step < 60, jumpHeld: true };
    });
    expect(ofType(events, 'jumped').map(({ inAir }) => inAir)).toEqual([false, true]);
    expect(GROUND - highest).toBeGreaterThan(jumpHeight({ definition: warrior }) + 24);

    const next = play(world, 0.6, (_world, step) => ({ jump: step === 0 || step === 20 }));
    expect(ofType(next, 'jumped')).toHaveLength(2); // landing gives the second jump back
  });

  it('gives the second jump after walking off an edge too', () => {
    const map = {
      solids: [
        { x: 0, y: 320, width: 240, height: 192 },
        { x: 240, y: GROUND, width: 560, height: 64 },
      ],
      spawnPoints: [{ id: 'start', x: 200, y: 320 }],
      enemySpawnGroups: [],
    };
    const world = arena({}, map);
    const events = play(world, 0.9, (_world, step) => ({ moveX: 1, jump: step >= 40 }));
    expect(ofType(events, 'jumped').map(({ inAir }) => inAir)).toEqual([true]);
  });

  it('forgives a jump just after an edge and just before landing', () => {
    const ledge = {
      enemySpawnGroups: [],
      solids: [
        { x: 0, y: GROUND - 32, width: 240, height: 96 },
        { x: 240, y: GROUND, width: 560, height: 64 },
      ],
      spawnPoints: [{ id: 'start', x: 200, y: GROUND - 32 }],
    };
    let airborneSteps = 0;
    const late = play(arena({}, ledge), 1, ({ player }) => {
      if (!player.body.grounded) airborneSteps++;
      return { moveX: 1, jump: airborneSteps === 3, jumpHeld: true };
    });
    expect(ofType(late, 'jumped')).toHaveLength(1);

    const early = play(arena({}, { enemySpawnGroups: [] }), 2, ({ player }, step) => {
      const aboutToLand = player.body.vy > 0 && player.body.y > GROUND - 25;
      return { jump: step === 0 || aboutToLand, jumpHeld: true };
    });
    expect(ofType(early, 'jumped').length).toBeGreaterThanOrEqual(2);
  });

  it('drops through a platform with down and jump, but not through the ground', () => {
    const world = arena(
      {},
      {
        enemySpawnGroups: [],
        oneWayPlatforms: [{ x: 160, y: 384, width: 96, height: 16 }],
        spawnPoints: [{ id: 'start', x: 200, y: 384 }],
      },
    );
    play(world, 1, (_world, step) => ({ down: true, jump: step === 5, jumpHeld: true }));
    expect(world.player.body.y).toBe(GROUND);
    play(world, 0.5, () => ({ down: true, jump: true }));
    expect(world.player.body.y).toBe(GROUND);
  });
});

describe('combat', () => {
  it('chains three different hits, each hitting once', () => {
    const world = arena({ stats: { ...mossling.stats, maxHp: 9999 } });
    play(world, 0.6, wait);
    const events = play(world, 1.3, mash);
    const attacks = ofType(events, 'attack-started').filter(({ actorId }) => actorId === 'player');
    expect(attacks.slice(0, 3).map(({ attackId }) => attackId)).toEqual([
      'warrior-slash-1',
      'warrior-slash-2',
      'warrior-slash-3',
    ]);
    const hits = hitsOn(events, 'enemy').map(({ attackId }) => attackId);
    expect(hits.slice(0, 3)).toEqual(['warrior-slash-1', 'warrior-slash-2', 'warrior-slash-3']);
  });

  it('starts the chain again after a pause', () => {
    const world = arena({}, { enemySpawnGroups: [] });
    const events = play(world, 2, (_world, step) => ({ attack: step === 0 || step === 60 }));
    expect(ofType(events, 'attack-started').map(({ attackId }) => attackId)).toEqual([
      'warrior-slash-1',
      'warrior-slash-1',
    ]);
  });

  it('misses behind the player and out of reach', () => {
    const behind = arena({ detectRange: { x: 1, y: 1 }, patrolSpeed: 0 });
    behind.player.facing = -1;
    expect(hitsOn(play(behind, 0.3, mash), 'enemy')).toEqual([]);
    const far = arena({ detectRange: { x: 1, y: 1 }, patrolSpeed: 0 });
    far.player.body.x = 100;
    expect(hitsOn(play(far, 0.3, mash), 'enemy')).toEqual([]);
  });

  it('defeats a Mossling in two to four seconds, and another one comes back', () => {
    const world = arena();
    const seconds: number[] = [];
    for (let i = 0; i < 40 && seconds.length === 0; i++) {
      if (ofType(play(world, 0.1, fighter), 'enemy-defeated').length > 0) seconds.push(i / 10);
    }
    expect(seconds[0]).toBeGreaterThan(0.8);
    expect(seconds[0]).toBeLessThan(4);
    world.player.body.x = 600; // enemies do not appear next to the player
    expect(ofType(play(world, 5, wait), 'enemy-spawned')).toHaveLength(1);
    expect(world.enemies).toHaveLength(1);
  });

  it('Cleave costs MP, has a cooldown, and hits several enemies', () => {
    const world = arena(
      { detectRange: { x: 1, y: 1 }, patrolSpeed: 0 },
      {
        enemySpawnGroups: [
          {
            ...{
              id: 'pack',
              enemyId: 'mossling',
              maxAlive: 3,
              respawnMs: 3000,
              level: 1,
              onDemand: false,
            },
            ...{ x: 205, y: 400, width: 60, height: 48 },
          },
        ],
      },
    );
    const first = play(world, 1.4, (_world, step) => ({ skillSlot: step === 0 ? 1 : null }));
    const hits = hitsOn(first, 'enemy');
    expect(new Set(hits.map(({ targetId }) => targetId)).size).toBe(3);
    for (const strike of [0, 1, 2, 3]) {
      const targets = hits.filter((hit) => hit.strike === strike).map(({ targetId }) => targetId);
      expect(new Set(targets).size, `strike ${strike}`).toBe(targets.length); // each once
      expect(targets, `strike ${strike}`).toHaveLength(3);
    }
    expect(world.player.mp).toBeLessThan(warrior.stats.maxMp - cleave.mpCost + 5);

    const again = play(world, 0.5, (_world, step) => ({ skillSlot: step === 0 ? 1 : null }));
    expect(ofType(again, 'skill-refused')).toMatchObject([{ reason: 'cooldown' }]);

    play(world, 4, wait);
    world.player.mp = 5;
    const poor = play(world, 0.1, (_world, step) => ({ skillSlot: step === 0 ? 1 : null }));
    expect(ofType(poor, 'skill-refused')).toMatchObject([{ reason: 'mp' }]);
    expect(ofType(poor, 'attack-started')).toEqual([]);
  });

  it('protects the player during Cleave, but not after it', () => {
    const world = arena({ attack: { ...mossling.attack, windupMs: 60, recoverMs: 60 } });
    const events = play(world, 6, ({ player }) => {
      if (player.attack) expect(player.attack.spec.id).toBe('cleave');
      player.mp = 50;
      return { skillSlot: 1 };
    });
    const casts = ofType(events, 'attack-started').filter(({ attackId }) => attackId === 'cleave');
    expect(casts.length).toBeGreaterThan(0);
    for (const { tick } of hitsOn(events, 'player')) {
      const during = casts.some((cast) => tick > cast.tick && tick < cast.tick + 74);
      expect(during).toBe(false);
    }
  });

  it('cannot lock an enemy in place for ever', () => {
    const world = arena({ stats: { ...mossling.stats, maxHp: 100000 } });
    const events = play(world, 12, fighter);
    const attacks = ofType(events, 'attack-started').filter(({ actorId }) => actorId !== 'player');
    expect(attacks.length).toBeGreaterThan(1);
  });

  it('warns before every attack, long enough to walk away', () => {
    const world = arena();
    let windupSteps = 0;
    const events = play(world, 20, ({ player, enemies: [enemy] }) => {
      if (!enemy || enemy.state !== 'windup') return {};
      windupSteps++;
      return { moveX: enemy.body.x < player.body.x ? 1 : -1 };
    });
    expect(windupSteps).toBeGreaterThan(30);
    expect(hitsOn(events, 'player')).toEqual([]);
  });

  it('makes a group line up instead of standing on one spot', () => {
    let close = 0;
    let steps = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const enemySpawnGroups = [{ ...dummies, maxAlive: 3 }];
      play(arena({}, { enemySpawnGroups }, seed), 8, ({ enemies }) => {
        const hunting = enemies.filter(({ state }) => state === 'chase' || state === 'windup');
        const [a, b] = hunting;
        if (a && b && hunting.length === 2) {
          steps++;
          if (Math.abs(a.body.x - b.body.x) < 12) close++;
        }
        return {};
      });
    }
    expect(steps).toBeGreaterThan(300);
    expect(close / steps).toBeLessThan(0.1);
  });

  it('hurts, defeats and respawns a player who does nothing', () => {
    const world = arena();
    const events = play(world, 60, wait);
    const hits = hitsOn(events, 'player');
    const total = hits.reduce((sum, { damage }) => sum + damage, 0);
    expect(total).toBeGreaterThanOrEqual(warrior.stats.maxHp);
    expect(hits.length).toBeGreaterThanOrEqual(6); // not over after one or two mistakes
    expect(ofType(events, 'player-defeated')).toHaveLength(1);
    expect(world.player.hp).toBe(0);
    expect(canRespawn(world.player)).toBe(true);

    const after = play(world, 0.1, () => ({ respawn: true }));
    expect(ofType(after, 'player-respawned')).toHaveLength(1);
    expect(world.player).toMatchObject({
      hp: warrior.stats.maxHp,
      mp: warrior.stats.maxMp,
      state: 'free',
    });
    expect(world.player.body.x).toBe(200);
  });

  it('ignores respawn while the player is alive', () => {
    const world = arena({}, { enemySpawnGroups: [] });
    play(world, 1, () => ({ moveX: 1 }));
    const x = world.player.body.x;
    expect(play(world, 0.1, () => ({ respawn: true }))).toEqual([]);
    expect(world.player.body.x).toBeGreaterThanOrEqual(x); // slides to a stop, does not go back
  });

  it('gives short protection after a hit', () => {
    const world = createWorld({
      ...content,
      map: {
        ...arena().map,
        enemySpawnGroups: [
          {
            ...{
              id: 'mob',
              enemyId: 'mossling',
              maxAlive: 6,
              respawnMs: 3000,
              level: 1,
              onDemand: false,
            },
            ...{ x: 150, y: 400, width: 100, height: 48 },
          },
        ],
      },
    });
    const ticks = hitsOn(play(world, 20, wait), 'player').map(({ tick }) => tick);
    expect(ticks.length).toBeGreaterThan(3);
    ticks.slice(1).forEach((tick, i) => {
      expect(tick - (ticks[i] as number)).toBeGreaterThanOrEqual(53); // 900 ms at 60 steps
    });
  });
});

const still = {
  ...{ detectRange: { x: 1, y: 1 }, patrolSpeed: 0 },
  stats: { ...mossling.stats, maxHp: 100000 },
};
const press =
  (skillSlot: 1 | 2): Bot =>
  (_world, step) => ({ skillSlot: step === 0 ? skillSlot : null });

describe.each(classes.map((entry) => [entry.name, entry] as const))('%s', (_name, playerClass) => {
  /** One Mossling, a little in front of the player. */
  const training = (distance = 60, enemy: Partial<EnemyDefinition> = still) => {
    const group = { ...dummies, x: 199 + distance, width: 2 };
    return arena(enemy, { enemySpawnGroups: [group] }, 1, playerClass);
  };
  const own = skills.filter(({ classId }) => classId === playerClass.id);

  it.each([1, -1] as const)(
    'hits a small enemy with every step of the combo (facing %i)',
    (way) => {
      const world = training(way * 46);
      world.player.facing = way;
      const events = play(world, 2.4, (_world, step) => ({ attack: step % 8 === 0 && step < 75 }));
      const hits = hitsOn(events, 'enemy').map(({ attackId }) => attackId);
      for (const { id } of playerClass.combo) expect(hits).toContain(id);
    },
  );

  it('defeats a Mossling in two to four seconds', () => {
    const world = training(60, {});
    let seconds = 0;
    while (seconds < 6 && ofType(play(world, 0.1, fighter), 'enemy-defeated').length === 0) {
      seconds += 0.1;
    }
    expect(seconds).toBeGreaterThan(0.7);
    expect(seconds).toBeLessThan(4);
  });

  it.each([1, 2] as const)(
    'hits with every strike of skill %i at the time of the effect',
    (slot) => {
      const skill = own[slot - 1];
      if (!skill) throw new Error('No skill');
      const world = training();
      const events = play(world, 4, press(slot));
      const [start] = ofType(events, 'attack-started');
      const hits = hitsOn(events, 'enemy');
      const strikes = [{ atMs: 0 }, ...skill.followUps];
      expect(hits.map(({ strike }) => strike)).toEqual(strikes.map((_, index) => index));
      hits.forEach((hit, index) => {
        const planned = skill.castTimeMs + (strikes[index]?.atMs ?? 0);
        const shownMs = ((hit.tick - (start?.tick ?? 0)) * 1000) / 60;
        expect(Math.abs(shownMs - planned), `strike ${index}`).toBeLessThan(40);
      });
      expect(world.player.cooldowns[skill.id]).toBeGreaterThan(0);
      expect(world.player.mp).toBeLessThan(playerClass.stats.maxMp);
    },
  );

  it('has an ultimate that reaches a whole group, is much stronger, and has a price', () => {
    const [skill, ultimate] = own;
    if (!skill || !ultimate) throw new Error('No skill');
    const total = (slot: 1 | 2) => {
      const enemySpawnGroups = [{ ...dummies, maxAlive: 5, x: 215, width: 90 }];
      const events = play(arena(still, { enemySpawnGroups }, 1, playerClass), 4, press(slot));
      const hits = hitsOn(events, 'enemy');
      if (slot === 2) expect(new Set(hits.map(({ targetId }) => targetId)).size).toBe(5);
      return hits.reduce((sum, { damage }) => sum + damage, 0);
    };
    expect(total(2)).toBeGreaterThan(total(1) * 1.3);
    expect(ultimate.mpCost).toBeGreaterThan(skill.mpCost);
    expect(ultimate.cooldownMs).toBeGreaterThanOrEqual(10000);
    expect(ultimate.mpCost).toBeLessThanOrEqual(playerClass.stats.maxMp);
  });

  it('cannot be hurt during the ultimate', () => {
    const angry = { ...still, detectRange: mossling.detectRange };
    const attack = { ...mossling.attack, windupMs: 60, recoverMs: 60 };
    const world = training(40, { ...angry, attack });
    const events = play(world, 1.2, press(2));
    expect(world.player.attack?.spec.protectsUser).toBe(true);
    expect(hitsOn(events, 'player')).toEqual([]);
  });
});

describe('projectiles', () => {
  const [mage, , , archer] = classes;

  it('fly over a distance that no sword reaches, and need time for it', () => {
    const range = (distance: number, playerClass: ClassDefinition) => {
      const group = { ...dummies, x: 199 + distance, width: 2 };
      const world = arena(still, { enemySpawnGroups: [group] }, 1, playerClass);
      const events = play(world, 1.5, (_world, step) => ({ attack: step === 0 }));
      return hitsOn(events, 'enemy')[0]?.tick ?? null;
    };
    expect(range(180, warrior)).toBeNull();
    const near = range(60, archer);
    const far = range(180, archer);
    expect(near).not.toBeNull();
    expect(far).toBeGreaterThan((near ?? 0) + 5);
    expect(range(500, archer)).toBeNull(); // it does not fly for ever
  });

  it('stop at a wall, but fly over a low step', () => {
    const behind = (height: number) => {
      const map = {
        solids: [
          { x: 0, y: GROUND, width: 800, height: 64 },
          { x: 240, y: GROUND - height, width: 32, height },
        ],
        enemySpawnGroups: [{ ...dummies, x: 299, width: 2 }],
      };
      const world = arena(still, map, 1, mage);
      return hitsOn(
        play(world, 1.5, (_world, step) => ({ attack: step === 0 })),
        'enemy',
      ).length;
    };
    expect(behind(96)).toBe(0);
    expect(behind(16)).toBe(1);
  });

  it('hit each enemy only once, at any speed of the game', () => {
    for (const rate of [20, 60, 120]) {
      const group = { ...dummies, maxAlive: 3, x: 260, width: 60 };
      const world = arena(still, { enemySpawnGroups: [group] }, 1, archer);
      const events = play(world, 1.5, (_world, step) => ({ attack: step === 0 }), rate);
      const targets = hitsOn(events, 'enemy').map(({ targetId }) => targetId);
      expect(targets.length, `${rate} steps`).toBeGreaterThan(0);
      expect(new Set(targets).size).toBe(targets.length);
    }
  });

  it('are forgotten when their flight is over', () => {
    const world = arena(still, { enemySpawnGroups: [] }, 1, mage);
    play(world, 0.3, (_world, step) => ({ attack: step === 0 }));
    expect(world.projectiles).toHaveLength(1);
    play(world, 2, wait);
    expect(world.projectiles).toEqual([]);
  });
});

describe('healing', () => {
  const priest = classes[4];

  it('gives HP back with the last strike, but never too much', () => {
    const world = arena(still, {}, 1, priest);
    const { maxHp } = priest.stats;
    world.player.hp = 10;
    const events = play(world, 4, press(2));
    const share = skills.find(({ id }) => id === 'lotus-sanctuary')?.healShare ?? 0;
    expect(ofType(events, 'healed')).toMatchObject([{ amount: Math.round(maxHp * share) }]);
    expect(world.player.hp).toBe(10 + Math.round(maxHp * share));

    const almost = arena(still, {}, 1, priest);
    almost.player.hp = maxHp - 3;
    expect(ofType(play(almost, 4, press(2)), 'healed')).toMatchObject([{ amount: 3 }]);
    expect(almost.player.hp).toBe(maxHp);
  });
});

describe('Sunleaf Meadow', () => {
  it('has a way up to every platform', () => {
    const { solids, oneWayPlatforms } = sunleafMeadow;
    const reach = jumpHeight({ definition: warrior }) - 4;
    for (const platform of oneWayPlatforms) {
      const from = [...solids, ...oneWayPlatforms].filter((step) => {
        const height = step.y - platform.y;
        const gap = Math.max(
          platform.x - step.x - step.width,
          step.x - platform.x - platform.width,
        );
        return height > 0 && height <= reach && gap <= 64;
      });
      expect(from, `platform at ${platform.x}, ${platform.y}`).not.toEqual([]);
    }
  });

  it('can be crossed from one end to the other and back', () => {
    const world = createWorld({ ...content, enemies: tameEnemies });
    const runner =
      (moveX: -1 | 1): Bot =>
      ({ player }) => ({
        moveX,
        jump: player.body.vx === 0 && player.body.grounded,
        jumpHeld: true,
      });
    play(world, 40, runner(1));
    expect(world.player.body.x).toBeGreaterThan(sunleafMeadow.width - 20);
    play(world, 40, runner(-1));
    expect(world.player.body.x).toBeLessThan(20);
  });

  it('needs only quick taps on the jump button to get over every step', () => {
    const calm = { ...content, enemies: tameEnemies };
    for (const airJumps of [0, 1]) {
      const movement = { ...warrior.movement, airJumps };
      const world = createWorld({ ...calm, playerClass: { ...warrior, movement } });
      play(world, 40, ({ player }) => ({
        moveX: 1,
        jump: player.body.vx === 0 && player.body.grounded,
        jumpHeld: false,
      }));
      expect(world.player.body.x, `${airJumps} air jumps`).toBeGreaterThan(
        sunleafMeadow.width - 20,
      );
    }
  });

  it('keeps enemies away from the start', () => {
    const world = createWorld(content);
    const events = play(world, 60, wait);
    expect(hitsOn(events, 'player')).toEqual([]);
    expect(ofType(events, 'enemy-noticed')).toEqual([]);
  });

  it('places every enemy group on flat ground', () => {
    const world = createWorld(content);
    for (const group of sunleafMeadow.enemySpawnGroups) {
      const y = group.y + group.height;
      const holds = sunleafMeadow.solids.some(
        (solid) =>
          solid.y === y && solid.x <= group.x && solid.x + solid.width >= group.x + group.width,
      );
      expect(holds, group.id).toBe(true);
    }
    play(world, 0.1, wait);
    for (const { body } of world.enemies) expect(body.grounded).toBe(true);
  });
});

const tame = { ...mossling.attack, damageCoefficient: 0, range: 1 };
const tameEnemies = content.enemies.map((enemy) => ({ ...enemy, attack: tame }));

describe('stability', () => {
  const chaos =
    (seed: number): Bot =>
    ({ player }, step) => {
      const noise = (salt: number) => Math.abs(Math.sin(step * 12.9898 + salt * 78.233 + seed)) % 1;
      const slow = Math.floor(step / 45) + seed;
      return {
        moveX: ([1, 1, -1, 0, 1] as const)[slow % 5] as -1 | 0 | 1,
        jump: noise(1) > 0.96,
        jumpHeld: noise(2) > 0.1,
        down: noise(3) > 0.9,
        attack: noise(4) > 0.9,
        skillSlot: noise(5) > 0.98 ? 1 : noise(5) < 0.02 ? 2 : null,
        respawn: player.state === 'defeated',
      };
    };

  it.each([0, 1, 2, 3, 4])('three minutes of random play stay inside the rules (%i)', (seed) => {
    const world = createWorld({ ...content, playerClass: classes[seed] ?? warrior }, seed);
    const alive = sunleafMeadow.enemySpawnGroups.reduce((sum, group) => sum + group.maxAlive, 0);
    play(world, 180, (current, step) => {
      const { player, enemies } = current;
      if (step % 10 === 0) {
        const bodies = [player.body, ...enemies.map(({ body }) => body)];
        for (const body of bodies) {
          expect(Number.isFinite(body.x + body.y + body.vx + body.vy)).toBe(true);
          expect(body.y).toBeLessThanOrEqual(480);
        }
        expect(player.hp).toBeGreaterThanOrEqual(0);
        expect(player.mp).toBeGreaterThanOrEqual(0);
        expect(player.hp).toBeLessThanOrEqual(world.kit.definition.stats.maxHp);
        expect(enemies.length).toBeLessThanOrEqual(alive);
        expect(world.projectiles.length).toBeLessThan(8);
        expect(new Set(enemies.map(({ id }) => id)).size).toBe(enemies.length);
      }
      return chaos(seed)(current, step);
    });
  });

  it('gives the same result for the same seed and the same buttons', () => {
    const log = () => play(createWorld(content, 9), 60, chaos(9));
    const first = log();
    expect(first.length).toBeGreaterThan(50);
    expect(log()).toEqual(first);
    expect(first.map(({ eventId }) => eventId)).toEqual(first.map((_, index) => index + 1));
  });

  it.each([20, 30, 60, 120])('plays the same fight at %i steps per second', (rate) => {
    const world = arena();
    const events: GameEvent[] = [];
    let steps = 0;
    while (ofType(events, 'enemy-defeated').length === 0 && steps < rate * 10) {
      const press = steps % Math.round(rate / 7.5) === 0;
      events.push(...play(world, 1 / rate, (now) => ({ ...fighter(now, 0), attack: press }), rate));
      steps++;
    }
    expect(steps / rate).toBeGreaterThan(0.8);
    expect(steps / rate).toBeLessThan(3.2);
    expect(hitsOn(events, 'enemy').length).toBeGreaterThanOrEqual(4);
  });
});
