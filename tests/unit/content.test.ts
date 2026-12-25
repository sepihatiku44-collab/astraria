import {
  assetManifests,
  gear,
  gearSets,
  grades,
  heroRig,
  isKnownLook,
  LOOKS,
  npcs,
  props,
  startContent,
} from '@aetheria/content';
import {
  classDefinitionSchema,
  GEAR_SLOTS,
  gearDefinitionSchema,
  gearSetSchema,
  gradeTableSchema,
  itemDefinitionSchema,
  levelCurveSchema,
  mapDefinitionSchema,
  monsterDefinitionSchema,
  npcDefinitionSchema,
  propDefinitionSchema,
  questDefinitionSchema,
  rigDefinitionSchema,
  type ClassDefinition,
  type MapDefinition,
} from '@aetheria/shared';
import {
  attacksOf as everyAttackOf,
  createWorld,
  DIRECTIONS,
  enterMap,
  helpersOf,
  heroOf,
  isBlocked,
  layersOf,
  npcInReach,
  TALK_RANGE,
  worthOf,
} from '@aetheria/game-rules';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clips as drawnClips } from '../../assets-source/hero/clips.mjs';

const { maps, heroes, monsters, items, quests, levels } = startContent;
const hero = heroOf(startContent, 'squire');
const attacksOf = (one: ClassDefinition) => [one.basicAttack, one.dash, ...one.skills];
const pictures = new Map(
  assetManifests.flatMap(({ sprites }) => sprites.map((sprite) => [sprite.id, sprite] as const)),
);
const atlases = new URL('../../apps/web/src/assets/atlases/', import.meta.url);

it('all content is valid', () => {
  maps.forEach((map) => mapDefinitionSchema.parse(map));
  items.forEach((item) => itemDefinitionSchema.parse(item));
  quests.forEach((quest) => questDefinitionSchema.parse(quest));
  levelCurveSchema.parse(levels);
  heroes.forEach((one) => classDefinitionSchema.parse(one));
  monsters.forEach((monster) => monsterDefinitionSchema.parse(monster));
  npcs.forEach((npc) => npcDefinitionSchema.parse(npc));
  props.forEach((prop) => propDefinitionSchema.parse(prop));
  gear.forEach((item) => gearDefinitionSchema.parse(item));
  rigDefinitionSchema.parse(heroRig);
  expect(new Set(gear.map(({ id }) => id)).size).toBe(gear.length);
});

describe('gear', () => {
  it('every Calling has five skills, a look and clothes that exist, and names of its own', () => {
    expect(heroes.map(({ id }) => id)).toEqual([
      ...['squire', 'acolyte', 'scout', 'apprentice'],
      ...['swiftblade', 'banneret', 'twinfang', 'duskblade'],
      ...['stillfist', 'starsage', 'dawnkeeper', 'wellcaller', 'beastfriend'],
    ]);
    for (const one of heroes) {
      expect(one.skills, one.id).toHaveLength(5);
      expect(isKnownLook(one.look), one.id).toBe(true);
      for (const [slot, id] of Object.entries(one.startGear))
        expect(gear.find((item) => item.id === id)?.slot, id).toBe(slot);
    }
    const ids = heroes.flatMap((one) => attacksOf(one).map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all blows of a combo and every leap fit into the time of the attack', () => {
    for (const skill of heroes.flatMap((one) => [one.basicAttack, ...one.skills])) {
      const { combo, leap, startupMs, recoveryMs } = skill;
      if (combo) {
        const lasts = combo.strikes * combo.everyMs;
        expect(lasts, skill.id).toBeLessThan(recoveryMs);
        // Even twice as fast there are not two blows in one step
        expect(combo.everyMs, skill.id).toBeGreaterThan(33);
      }
      if (leap) expect(leap.takesMs, skill.id).toBeLessThanOrEqual(startupMs);
    }
  });

  it('the rig has the clips that were drawn', () => {
    for (const [name, { frames, frameRate }] of Object.entries(heroRig.clips)) {
      const drawn = drawnClips[name];
      expect(drawn?.count, name).toBe(frames);
      // Without a frame rate the rules say which frame it is
      if (frameRate !== null) expect(drawn?.frameRate, name).toBe(frameRate);
    }
  });

  it('everything that can be worn has pictures on the same rig', () => {
    const layers = new Map(assetManifests.flatMap((m) => m.layers.map((name) => [name, m])));
    for (const item of gear) {
      const manifest = assetManifests.find(({ id }) => id === item.id);
      expect(manifest?.rig, item.id).toBe(heroRig.id);
      expect(manifest?.layers, item.id).toContain(`${item.id}-front`);
      expect(pictures.has(`gear-${item.id}`), item.id).toBe(true);
    }
    for (const look of [hero.startGear, { head: 'tide-helm' }]) {
      const figure = layersOf(heroRig, hero.look, look, gear).filter(({ gearId }) => !gearId);
      const { face, hair } = hero.look;
      // Short hair has nothing behind the body
      const from = figure.flatMap(({ sprite }) => layers.get(sprite)?.id ?? []);
      expect(from).toEqual(['hero', face, hair]);
    }
    const drawn = assetManifests.filter(({ rig, id }) => rig && id !== 'hero');
    const wanted = [...gear, ...LOOKS.face, ...LOOKS.hair].map(({ id }) => id);
    expect(drawn.map(({ id }) => id).sort()).toEqual(wanted.sort());
  });

  it('every hair can go under a helmet, and long hair hangs behind the body', () => {
    const layers = new Set(assetManifests.flatMap((manifest) => manifest.layers));
    for (const { id } of LOOKS.hair)
      for (const layer of [id, `${id}-pressed`]) expect(layers.has(layer), layer).toBe(true);
    for (const layer of ['hair-flowing-back', 'hair-ponytail-pressed-back'])
      expect(layers.has(layer), layer).toBe(true);
    expect(isKnownLook(hero.look)).toBe(true);
    expect(isKnownLook({ ...hero.look, hair: 'hair-of-somebody-else' })).toBe(false);
  });

  it('has strength for everything but costumes, and more on higher levels', () => {
    gradeTableSchema.parse(grades);
    const all = Object.values(grades).reduce((sum, { chance }) => sum + chance, 0);
    expect(all).toBeCloseTo(1, 9);
    for (const { id, slot, strength } of gear) {
      expect(strength === null, id).toBe(slot === 'costume');
      if (strength) expect(worthOf(strength), id).toBeGreaterThan(3);
    }
    const best = (slot: string, from: number, to: number) =>
      gear.flatMap((item) =>
        item.strength && item.slot === slot && item.level >= from && item.level <= to
          ? [worthOf(item.strength)]
          : [],
      );
    for (const slot of ['weapon', 'offhand', 'head', 'body', 'gloves', 'boots', 'accessory-1'])
      expect(Math.min(...best(slot, 5, 8)), slot).toBeGreaterThan(Math.max(...best(slot, 1, 1)));
  });

  it('every piece with strength can be found somewhere', () => {
    const left = new Set(monsters.flatMap((one) => one.gear.flatMap(({ pieces }) => pieces)));
    for (const { rewards } of quests) rewards.gearIds.forEach((id) => left.add(id));
    expect([...left].sort()).toEqual(
      gear
        .filter(({ strength }) => strength)
        .map(({ id }) => id)
        .sort(),
    );
    for (const grade of Object.keys(grades))
      expect(pictures.has(`chest-${grade}`), grade).toBe(true);
  });

  it('every set has real pieces for different slots, and every aura has its pictures', () => {
    for (const set of gearSets) {
      gearSetSchema.parse(set);
      const slots = set.pieces.map((id) => gear.find((item) => item.id === id)?.slot);
      expect(slots).not.toContain(undefined);
      expect(new Set(slots).size).toBe(set.pieces.length);
    }
    const buffs = [
      ...heroes.flatMap(({ skills }) => skills.filter(({ buff }) => buff)),
      ...items.filter(({ use }) => use?.buff),
    ];
    for (const { id } of [...gearSets, ...buffs]) {
      for (const part of ['ground', 'back', 'front'])
        expect(pictures.has(`aura-${id}-${part}`), `${id} ${part}`).toBe(true);
    }
  });

  it('every slot can be found in the table', () =>
    expect(Object.keys(heroRig.slots).sort()).toEqual([...GEAR_SLOTS].sort()));
});

/** Everywhere the hero can walk to from the start of a map. */
function reachedOn(map: MapDefinition) {
  const world = createWorld(startContent, 1);
  enterMap(world, map.id, map.spawn);
  const steps = 16;
  const reached = new Set<string>();
  const open = [map.spawn];
  while (open.length > 0) {
    const place = open.pop();
    if (!place) break;
    const key = `${place.x},${place.y}`;
    if (reached.has(key) || isBlocked(world.obstacles, place, hero.radius)) continue;
    reached.add(key);
    for (const [dx, dy] of [
      [steps, 0],
      [-steps, 0],
      [0, steps],
      [0, -steps],
    ] as const) {
      open.push({ x: place.x + dx, y: place.y + dy });
    }
  }
  const canReach = (goal: { x: number; y: number }, near: number) =>
    [...reached].some((key) => {
      const [x = 0, y = 0] = key.split(',').map(Number);
      return Math.hypot(x - goal.x, y - goal.y) <= near;
    });
  return { world, canReach };
}

describe.each(maps.map((map) => [map.id, map] as const))('the map %s', (_id, map) => {
  const { world, canReach } = reachedOn(map);

  it('everyone on it can be reached on foot', () => {
    for (const npc of map.npcs) {
      expect(npcs.map(({ id }) => id)).toContain(npc.npcId);
      expect(canReach(npc, TALK_RANGE - 6), npc.npcId).toBe(true);
    }
    expect(world.monsters.length).toBeGreaterThan(0);
    for (const { home, id, definition } of world.monsters) {
      expect(canReach(home, 24), `monster ${id}`).toBe(true);
      expect(isBlocked(world.obstacles, home, definition.radius)).toBe(false);
    }
    expect(npcInReach(map, map.spawn)).toBeNull();
  });

  it('the start is safe: no monster can see it', () => {
    for (const { home, definition } of world.monsters) {
      const far = Math.hypot(home.x - map.spawn.x, home.y - map.spawn.y);
      expect(far).toBeGreaterThan(definition.leashRange);
    }
  });

  it('every portal can be reached, and leads to a free place beside the way back', () => {
    expect(map.portals.length).toBeGreaterThan(0);
    for (const portal of map.portals) {
      expect(canReach(portal, portal.radius - 4), portal.id).toBe(true);
      const other = maps.find(({ id }) => id === portal.toMapId);
      if (!other) throw new Error(`No map "${portal.toMapId}"`);
      enterMap(world, other.id, portal.to);
      expect(isBlocked(world.obstacles, portal.to, hero.radius)).toBe(false);
      for (const back of other.portals)
        expect(Math.hypot(back.x - portal.to.x, back.y - portal.to.y)).toBeGreaterThan(back.radius);
    }
  });
});

it('every item, monster, map and quest that something names exists', () => {
  const has = (list: readonly { id: string }[], id: string) =>
    expect(
      list.some((entry) => entry.id === id),
      id,
    ).toBe(true);
  for (const { loot } of monsters) for (const { itemId } of loot) has(items, itemId);
  for (const { portals } of maps)
    for (const { afterQuest } of portals) if (afterQuest) has(quests, afterQuest);
  for (const { npcId, after, objectives, rewards } of quests) {
    has(npcs, npcId);
    if (after) has(quests, after);
    for (const objective of objectives) {
      if (objective.type === 'defeat') has(monsters, objective.monsterId);
      else if (objective.type === 'collect') has(items, objective.itemId);
      else has(maps, objective.mapId);
    }
    for (const { itemId } of rewards.items) has(items, itemId);
    for (const id of rewards.gearIds)
      expect(gear.find((item) => item.id === id)?.earned).toBe(true);
  }
});

describe('the pictures', () => {
  it('monsters and people have every clip in all eight directions', () => {
    const clips: [string, string[]][] = [
      ...monsters.map(({ id }): [string, string[]] => [
        id,
        ['idle', 'hop', 'windup', 'leap', 'hurt', 'defeated'],
      ]),
      ...npcs.map(({ id }): [string, string[]] => [id, ['idle', 'talk']]),
      ...heroes
        .flatMap(helpersOf)
        .map(({ id }): [string, string[]] => [id, ['idle', 'hop', 'strike']]),
    ];
    for (const [id, names] of clips) {
      for (const name of names) {
        for (const direction of DIRECTIONS) {
          expect(pictures.has(`${id}-${name}-${direction}`), `${id}-${name}-${direction}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('every prop, portrait and icon exists', () => {
    const wanted = [
      ...props.map(({ id }) => `prop-${id}`),
      ...['item-coin', ...items.map(({ id }) => `item-${id}`)],
      ...items.filter(({ use }) => use).map(({ id }) => `icon-${id}`),
      ...[...heroes, ...npcs].map(({ id }) => `portrait-${id}`),
      ...heroes.flatMap(attacksOf).map(({ id }) => `icon-${id}`),
    ];
    for (const id of wanted) expect(pictures.has(id), id).toBe(true);
  });

  it('every effect that the game asks for exists', () => {
    const code = [
      'attack-effects',
      'blade-effects',
      'calling-effects',
      'sage-effects',
      'caller-effects',
      'attack-views',
    ]
      .map((name) => new URL(`../../apps/web/src/game/${name}.ts`, import.meta.url))
      .map((url) => readFileSync(url, 'utf8'))
      .join('\n');
    const asked = [
      ...[...code.matchAll(/(?:(?:spriteId|sigil|ring): |blade\()'([a-z-]+)'/g)].map(
        ([, id]) => id ?? '',
      ),
      ...[...code.matchAll(/'(mote-[a-z]+)'/g)].map(([, id]) => id ?? ''),
      ...[...code.matchAll(/`([a-z-]+-)\$\{direction(?:Of\([^`]+\))?\}`/g)].map(
        ([, id]) => `${id}s`,
      ),
    ];
    expect(asked.length).toBeGreaterThan(20);
    for (const id of asked) expect(pictures.has(id), id).toBe(true);
    const flying = heroes.flatMap(everyAttackOf);
    for (const { id } of flying.filter(({ shot }) => shot))
      for (let turn = 0; turn < 16; turn++)
        expect(
          pictures.has(`shot-${id}`) || pictures.has(`shot-${id}-${turn}`),
          `${id} ${turn}`,
        ).toBe(true);
  });

  it('every frame is in its atlas, and nothing is called final yet', () => {
    const jsonIn = (folder: URL) =>
      readdirSync(folder)
        .filter((name) => name.endsWith('.json'))
        .map((name) => name.slice(0, -5));
    const isGear = ({ id, rig }: (typeof assetManifests)[number]) =>
      rig !== undefined && id !== rig;
    for (const [folder, ids] of [
      ['.', assetManifests.filter((manifest) => !isGear(manifest))],
      ['gear', assetManifests.filter(isGear)],
    ] as const) {
      expect(jsonIn(new URL(`${folder}/`, atlases)).sort()).toEqual(ids.map(({ id }) => id).sort());
    }
    for (const manifest of assetManifests) {
      const { id, sprites, layers, license } = manifest;
      expect(license.stage).toBe('placeholder');
      const atlas: { frames: object } = JSON.parse(
        readFileSync(new URL(`${isGear(manifest) ? 'gear/' : ''}${id}.json`, atlases), 'utf8'),
      );
      // Every layer has every frame of the rig. So all of them can follow one clock
      const onRig = layers.flatMap((layer) =>
        Object.entries(heroRig.clips).flatMap(([clip, { frames }]) =>
          DIRECTIONS.map((direction) => ({ id: `${layer}-${clip}-${direction}`, frames })),
        ),
      );
      const wanted = [...sprites, ...onRig].flatMap(({ id: sprite, frames }) =>
        Array.from({ length: frames }, (_, i) => `${sprite}_${i}`),
      );
      expect(Object.keys(atlas.frames).sort(), id).toEqual(wanted.sort());
    }
  });
});
