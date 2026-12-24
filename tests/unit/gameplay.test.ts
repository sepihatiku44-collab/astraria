import { cleave, hitboxes, mossling, sunleafMeadow, warrior } from '@astraria/content';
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
import type { EnemyDefinition, MapDefinition } from '@astraria/shared';
import { describe, expect, it } from 'vitest';

// Plays the real content without a browser. Small bots press the buttons.

const content: WorldContent = {
  map: sunleafMeadow,
  playerClass: warrior,
  skills: [cleave],
  hitboxes,
  enemies: [mossling],
};
const GROUND = 448;

const dummies = {
  ...{ id: 'dummy', enemyId: 'mossling', maxAlive: 1, respawnMs: 3000 },
  ...{ x: 210, y: 400, width: 100, height: 48 },
};

/** A flat field with one enemy, 60 pixels in front of the player. */
function arena(
  enemy: Partial<EnemyDefinition> = {},
  map: Partial<MapDefinition> = {},
  seed = 1,
): World {
  return createWorld(
    {
      ...content,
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
            ...{ id: 'pack', enemyId: 'mossling', maxAlive: 3, respawnMs: 3000 },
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
    expect(world.player).toMatchObject({ hp: 120, mp: 50, state: 'free' });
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
            ...{ id: 'mob', enemyId: 'mossling', maxAlive: 6, respawnMs: 3000 },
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
    const world = createWorld({ ...content, enemies: [{ ...mossling, attack: tame }] });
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
    const calm = { ...content, enemies: [{ ...mossling, attack: tame }] };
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
        skillSlot: noise(5) > 0.98 ? 1 : null,
        respawn: player.state === 'defeated',
      };
    };

  it.each([1, 2, 3, 4])('three minutes of random play stay inside the rules (%i)', (seed) => {
    const world = createWorld(content, seed);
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
        expect(enemies.length).toBeLessThanOrEqual(alive);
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
