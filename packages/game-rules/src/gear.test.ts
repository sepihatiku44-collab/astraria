import type { RigDefinition } from '@aetheria/shared';
import { describe, expect, it } from 'vitest';
import { completeSet, layersOf, takeOff, wear } from './gear';
import { play, testGear, testWorld } from './world/test-world';

const pair = (name: string) => ({ front: name, back: `${name}-back` });
const rig: RigDefinition = {
  id: 'test',
  layers: [
    ...[
      'cape-back',
      'weapon-back',
      'clothes-back',
      'other-back',
      'hair-back',
      'body',
      'clothes',
      'cape',
    ],
    ...['face', 'hair', 'other', 'weapon'],
  ],
  slots: {
    ...{ weapon: pair('weapon'), offhand: pair('other'), head: pair('other') },
    ...{ body: pair('clothes'), gloves: pair('other'), boots: pair('other') },
    ...{ 'accessory-1': pair('cape'), 'accessory-2': pair('other'), costume: pair('other') },
  },
  clips: { idle: { frames: 1, frameRate: null } },
  pivot: { x: 0.5, y: 1 },
};
const look = { face: 'face', hair: 'hair' };
const sprites = (worn: Parameters<typeof layersOf>[2]) =>
  layersOf(rig, look, worn, testGear).map(({ sprite }) => sprite);

describe('layersOf', () => {
  it('shows only the figure when nothing is worn', () =>
    expect(sprites({})).toEqual(['hair-back', 'body', 'face', 'hair']));

  it('lays each slot before and behind the body, in the order of the table', () =>
    expect(sprites({ weapon: 'sword', 'accessory-1': 'cape', body: 'coat' })).toEqual([
      ...['cape-back', 'sword-back', 'coat-back', 'hair-back', 'body', 'coat-front', 'cape-front'],
      ...['face', 'hair', 'sword-front'],
    ]));

  it('a hat presses the hair', () =>
    expect(sprites({ head: 'hat' })).toEqual(
      expect.arrayContaining(['hair-pressed', 'hair-pressed-back', 'hat-front', 'hat-back']),
    ));

  it('a costume hides what is below it, and leaves the rest', () => {
    const shown = sprites({ costume: 'robe', body: 'coat', 'accessory-1': 'cape', weapon: 'axe' });
    expect(shown).toEqual(expect.arrayContaining(['robe-front', 'axe-front']));
    expect(shown.join()).not.toMatch(/coat|cape/);
  });

  it('leaves out gear that it does not know', () =>
    expect(sprites({ weapon: 'from-the-future' })).toEqual(['hair-back', 'body', 'face', 'hair']));
});

describe('wear and takeOff', () => {
  it('puts something into its own slot, and the old thing comes off', () => {
    const world = testWorld();
    expect(wear(world, world.player, 'axe')).toBe(true);
    expect(world.player.worn).toEqual({ weapon: 'axe', body: 'coat' });
    expect(takeOff(world.player, 'body')).toBe(true);
    expect(world.player.worn).toEqual({ weapon: 'axe' });
  });

  it('refuses what does not exist, an empty slot, and someone who is defeated', () => {
    const world = testWorld();
    expect(wear(world, world.player, 'nothing')).toBe(false);
    expect(takeOff(world.player, 'head')).toBe(false);
    world.player.defeatedMs = 0;
    expect(wear(world, world.player, 'axe')).toBe(false);
    expect(takeOff(world.player, 'weapon')).toBe(false);
    expect(world.player.worn).toEqual({ weapon: 'sword', body: 'coat' });
  });

  it('is kept after a defeat', () => {
    const world = testWorld();
    wear(world, world.player, 'hat');
    world.player.defeatedMs = 2000;
    play(world, 0.1, { respawn: true });
    expect(world.player.defeatedMs).toBeNull();
    expect(world.player.worn).toMatchObject({ head: 'hat' });
  });
});

describe('completeSet', () => {
  const set = { id: 'traveller', name: 'Traveller', pieces: ['coat', 'cape'] };
  const of = (worn: Parameters<typeof completeSet>[0]) =>
    completeSet(worn, testGear, [set])?.id ?? null;

  it('needs every piece', () => {
    expect(of({ body: 'coat' })).toBeNull();
    expect(of({ body: 'coat', 'accessory-1': 'cape', weapon: 'axe' })).toBe('traveller');
  });

  it('does not count what a costume covers', () =>
    expect(of({ body: 'coat', 'accessory-1': 'cape', costume: 'robe' })).toBeNull());
});
