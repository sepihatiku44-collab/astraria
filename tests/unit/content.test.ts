import { assetManifests, npcs, props, startContent } from '@aetheria/content';
import {
  classDefinitionSchema,
  mapDefinitionSchema,
  monsterDefinitionSchema,
  npcDefinitionSchema,
  propDefinitionSchema,
} from '@aetheria/shared';
import { createWorld, isBlocked, npcInReach, TALK_RANGE } from '@aetheria/game-rules';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const { map, hero, monsters } = startContent;
const pictures = new Map(
  assetManifests.flatMap(({ sprites }) => sprites.map((sprite) => [sprite.id, sprite] as const)),
);
const atlases = new URL('../../apps/web/src/assets/atlases/', import.meta.url);

it('all content is valid', () => {
  mapDefinitionSchema.parse(map);
  classDefinitionSchema.parse(hero);
  monsters.forEach((monster) => monsterDefinitionSchema.parse(monster));
  npcs.forEach((npc) => npcDefinitionSchema.parse(npc));
  props.forEach((prop) => propDefinitionSchema.parse(prop));
});

describe('the map', () => {
  const world = createWorld(startContent, 1);
  const steps = 16;

  /** Everywhere the hero can walk to from the start. */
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

  it('everyone on it can be reached on foot', () => {
    for (const npc of map.npcs) {
      expect(npcs.map(({ id }) => id)).toContain(npc.npcId);
      expect(canReach(npc, TALK_RANGE - 6), npc.npcId).toBe(true);
    }
    for (const { home, id } of world.monsters) {
      expect(canReach(home, steps * 1.5), `monster ${id}`).toBe(true);
      expect(isBlocked(world.obstacles, home, 9)).toBe(false);
    }
    expect(npcInReach(map, map.spawn)).toBeNull();
  });

  it('the start is safe: no monster can see it', () => {
    for (const { home, definition } of world.monsters) {
      const far = Math.hypot(home.x - map.spawn.x, home.y - map.spawn.y);
      expect(far).toBeGreaterThan(definition.leashRange);
    }
  });
});

describe('the pictures', () => {
  const directions = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];

  it('everyone has every clip in all eight directions', () => {
    const clips: [string, string[]][] = [
      [hero.id, ['idle', 'walk', 'swing', 'crescent', 'hurt', 'defeated']],
      ...monsters.map(({ id }): [string, string[]] => [
        id,
        ['idle', 'hop', 'windup', 'leap', 'hurt', 'defeated'],
      ]),
      ...npcs.map(({ id }): [string, string[]] => [id, ['idle', 'talk']]),
    ];
    for (const [id, names] of clips) {
      for (const name of names) {
        for (const direction of directions) {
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
      ...[hero, ...npcs].map(({ id }) => `portrait-${id}`),
      ...[hero.basicAttack, ...hero.skills].map(({ id }) => `icon-${id}`),
    ];
    for (const id of wanted) expect(pictures.has(id), id).toBe(true);
  });

  it('every effect that the game asks for exists', () => {
    const code = readFileSync(
      new URL('../../apps/web/src/game/attack-effects.ts', import.meta.url),
      'utf8',
    );
    const asked = [
      ...[...code.matchAll(/spriteId: '([a-z-]+)'/g)].map(([, id]) => id ?? ''),
      ...[...code.matchAll(/'(mote-[a-z]+)'/g)].map(([, id]) => id ?? ''),
      ...[...code.matchAll(/play\(`([a-z-]+)\$\{direction\}`/g)].map(([, id]) => `${id}s`),
    ];
    expect(asked.length).toBeGreaterThan(20);
    for (const id of asked) expect(pictures.has(id), id).toBe(true);
  });

  it('every frame is in its atlas, and nothing is called final yet', () => {
    const files = readdirSync(atlases).filter((name) => name.endsWith('.json'));
    expect(files.sort()).toEqual(assetManifests.map(({ id }) => `${id}.json`).sort());
    for (const { id, sprites, license } of assetManifests) {
      expect(license.stage).toBe('placeholder');
      const atlas: { frames: object } = JSON.parse(
        readFileSync(new URL(`${id}.json`, atlases), 'utf8'),
      );
      const names = new Set(Object.keys(atlas.frames));
      for (const { id: sprite, frames } of sprites) {
        for (let i = 0; i < frames; i++) {
          expect(names.has(`${sprite}_${i}`) || (frames === 1 && names.has(sprite)), sprite).toBe(
            true,
          );
        }
      }
    }
  });
});
