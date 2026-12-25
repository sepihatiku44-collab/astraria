import type { ClassDefinition, HelperDefinition } from '@aetheria/shared';
import { describe, expect, it } from 'vitest';
import { frameOfHelper, helperOfFrame } from '../net/frames';
import { distanceBetween } from './geometry';
import { hurtPlayer } from './player';
import { lost, play, press, standoff, typesOf } from './test-world';

const quiet = { startupMs: 100, recoveryMs: 100, cooldownMs: 300, lunge: 0, sfxId: 'poke' };
const calmPup: HelperDefinition = {
  ...{ id: 'pup', name: 'Pup', radius: 6, moveSpeed: 150, sees: 200 },
  attack: {
    ...{ id: 'nip', name: 'Nip', description: 'For tests.', ...quiet },
    ...{ reach: 40, arc: 360, coefficient: 0.5, maxTargets: 1, knockback: 0 },
  },
};
const pup: HelperDefinition = { ...calmPup, eager: true };
type Skill = ClassDefinition['basicAttack'];

/** The test hero with another first skill, and perhaps a companion. */
function scene(
  { companion, ...change }: Partial<Skill> & { companion?: HelperDefinition },
  ...places: (readonly [number, number])[]
) {
  const made = standoff('hero', ...places);
  const { hero } = made.player;
  const [first, ...rest] = hero.skills;
  if (!first) throw new Error('No skill');
  const none = { coefficient: 0, maxTargets: 0 };
  made.player.hero = {
    ...hero,
    ...(companion && { companion }),
    skills: [{ ...first, ...none, ...change }, ...rest],
  };
  return made;
}
const calls = { helper: pup, count: 2, lastsMs: 2000 };

describe('helpers that are called', () => {
  it('come, fight for their player with their strength, and go when their time is over', () => {
    const { world, player, monsters } = scene({ calls }, [120, 0]);
    press(world, { skillSlot: 1 });
    const events = play(world, 1.8);
    expect(world.helpers).toHaveLength(2);
    expect(typesOf(events).filter((type) => type === 'helper-came')).toHaveLength(2);
    const hits = events.filter((event) => event.type === 'monster-hit');
    expect(hits.length).toBeGreaterThan(1);
    for (const hit of hits) {
      expect(hit).toMatchObject({ playerId: player.id, skillId: 'nip' });
      // Half of 20 power
      expect(hit.damage).toBeGreaterThan(7);
      expect(hit.damage).toBeLessThan(13);
    }
    expect(monsters[0]?.harm[player.id]).toBe(lost(monsters)[0]);
    expect(typesOf(play(world, 1))).toContain('helper-left');
    expect(world.helpers).toEqual([]);
  });

  it('go for the same monster, the one nearest to their player', () => {
    const { world, monsters } = scene({ calls }, [-90, 0], [60, 0]);
    press(world, { skillSlot: 1 });
    play(world, 1);
    expect(world.helpers.map(({ targetId }) => targetId)).toEqual([
      monsters[1]?.id,
      monsters[1]?.id,
    ]);
  });

  it('are never more than one call brings', () => {
    const { world } = scene({ calls, cooldownMs: 500 });
    for (let n = 0; n < 3; n++) {
      press(world, { skillSlot: 1 });
      play(world, 0.7);
    }
    expect(world.helpers).toHaveLength(2);
  });

  it('leave when their player falls, and with their player when that one goes', () => {
    const fallen = scene({ calls });
    press(fallen.world, { skillSlot: 1 });
    play(fallen.world, 0.5);
    hurtPlayer(fallen.world, fallen.player, 1000);
    play(fallen.world, 0.1);
    expect(fallen.world.helpers).toEqual([]);
    const gone = scene({ calls });
    press(gone.world, { skillSlot: 1 });
    play(gone.world, 0.5);
    gone.world.players = [];
    play(gone.world, 0.1);
    expect(gone.world.helpers).toEqual([]);
  });
});

describe('a companion', () => {
  it('is always there, follows, and keeps up with its player', () => {
    const { world, player } = scene({ companion: calmPup });
    play(world, 0.1);
    expect(world.helpers).toHaveLength(1);
    play(world, 2, { moveY: -1, moveX: 1 });
    const [helper] = world.helpers;
    expect(distanceBetween(helper?.position ?? { x: 0, y: 0 }, player.position)).toBeLessThan(70);
    // Somewhere it could never walk to
    player.position = { x: 580, y: 40 };
    play(world, 0.1);
    expect(distanceBetween(helper?.position ?? { x: 0, y: 0 }, player.position)).toBeLessThan(40);
  });

  it('begins no fight, but joins in', () => {
    const { world, monsters } = scene({ companion: calmPup }, [100, 0]);
    const [monster] = monsters;
    if (!monster) throw new Error('No monster');
    Object.assign(monster, { state: 'idle', restMs: 60_000 });
    play(world, 1);
    expect(lost(monsters)).toEqual([0]);
    Object.assign(monster, { state: 'stunned', stateMs: 0, stunMs: 60_000 });
    play(world, 2);
    expect(lost(monsters)[0]).toBeGreaterThan(10);
  });

  it('makes room for somebody who comes instead, and is back afterwards', () => {
    const big = { ...pup, id: 'big' };
    const { world } = scene({
      companion: calmPup,
      calls: { helper: big, count: 1, lastsMs: 1000, instead: true },
    });
    play(world, 0.1);
    press(world, { skillSlot: 1 });
    play(world, 0.6);
    expect(world.helpers.map(({ definition }) => definition.id)).toEqual(['big']);
    play(world, 1.2);
    expect(world.helpers.map(({ definition }) => definition.id)).toEqual(['pup']);
  });
});

describe('an order', () => {
  const attack = {
    ...pup.attack,
    ...{ id: 'pounce', coefficient: 2, startupMs: 200, reach: 40 },
    leap: { range: 300, beyond: 0, takesMs: 150 },
  };

  it('sends a helper to whatever the player points at', () => {
    const { world, monsters } = scene(
      { companion: calmPup, orders: { range: 200, attack } },
      [150, 60],
      [-90, 0],
    );
    for (const monster of monsters) Object.assign(monster, { state: 'idle', restMs: 60_000 });
    play(world, 0.5);
    press(world, { skillSlot: 1, aim: { x: 150, y: 60 } });
    const events = play(world, 0.6);
    expect(events.filter(({ type }) => type === 'helper-struck')).toHaveLength(1);
    const [far = 0, near] = lost(monsters);
    expect(far).toBeGreaterThan(30);
    expect(near).toBe(0);
  });

  it('reaches no farther than the skill allows, whatever a browser asks for', () => {
    const { world, monsters } = scene(
      { companion: calmPup, orders: { range: 100, attack } },
      [330, 0],
    );
    for (const monster of monsters) Object.assign(monster, { state: 'idle', restMs: 60_000 });
    press(world, { skillSlot: 1, aim: { x: 330, y: 0 } });
    play(world, 0.6);
    expect(lost(monsters)).toEqual([0]);
  });

  it('makes all of them faster for a while', () => {
    const hits = (share: number) => {
      const { world, monsters } = scene(
        { companion: pup, orders: { range: 0, hurry: { share, durationMs: 5000 } } },
        [40, 0],
      );
      play(world, 0.2);
      press(world, { skillSlot: 1 });
      play(world, 4);
      return lost(monsters)[0] ?? 0;
    };
    expect(hits(2)).toBeGreaterThan(hits(1) * 1.5);
  });
});

it('other browsers see where a helper is and what it does', () => {
  const { world } = scene({ companion: pup }, [40, 0]);
  play(world, 0.55);
  const [helper] = world.helpers;
  if (!helper) throw new Error('No helper');
  world.content = { ...world.content, heroes: [world.player.hero] };
  helper.attack = {
    ...{ skill: pup.attack, ageMs: 40, struck: false },
    target: { x: 0, y: 0 },
    leapt: 0,
  };
  const seen = helperOfFrame(world.content, frameOfHelper(helper), 20);
  expect(seen).toMatchObject({ id: helper.id, playerId: 'me', definition: { id: 'pup' } });
  expect(seen?.attack).toMatchObject({ skill: { id: 'nip' }, ageMs: 60 });
  expect(helperOfFrame({ ...world.content, heroes: [] }, frameOfHelper(helper))).toBeNull();
});
