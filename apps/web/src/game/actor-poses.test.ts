import {
  actorAssets,
  classes,
  heroAssets,
  hitboxes,
  skills,
  startContent,
} from '@astraria/content';
import {
  attackDurationMs,
  createWorld,
  specFromComboHit,
  specFromSkill,
  type EnemyState,
  type Player,
} from '@astraria/game-rules';
import { describe, expect, it } from 'vitest';
import { createPoses, type Pose } from './actor-poses';

const world = createWorld(startContent);
const sprites = [actorAssets, ...Object.values(heroAssets)].flatMap((manifest) => manifest.sprites);
const { attackPose, enemyPose, playerPose } = createPoses(sprites);
const frameCounts = new Map(sprites.map(({ id, frames }) => [id, frames.length]));
const expectPicture = ({ spriteId, frame }: Pose) => {
  expect(frameCounts.has(spriteId), spriteId).toBe(true);
  expect(frame).toBeGreaterThanOrEqual(0);
  expect(frame).toBeLessThan(frameCounts.get(spriteId) as number);
};

const specs = [
  ...classes.flatMap(({ combo }) => combo).map((hit) => specFromComboHit(hit, hitboxes)),
  ...skills.map((skill) => specFromSkill(skill, hitboxes)),
];

describe.each(specs)('attack $id', (spec) => {
  const frameAt = (elapsedMs: number) =>
    attackPose({ spec, elapsedMs, strikeIndex: 0, startedStrikes: 0, hitIds: [] }).frame;

  it('shows every frame of its animation in order', () => {
    const shown: number[] = [];
    for (let ms = 0; ms < attackDurationMs(spec); ms++) {
      const frame = frameAt(ms);
      if (shown.at(-1) !== frame) shown.push(frame);
    }
    const count = frameCounts.get(spec.animationId) as number;
    expect(shown).toEqual(Array.from({ length: count }, (_, index) => index));
  });

  it('changes the picture at the moment it can hit', () => {
    expect(frameAt(spec.startupMs)).toBe(frameAt(spec.startupMs - 1) + 1);
  });

  // During eight fast cuts nobody sees the hero, and a falcon fights without the archer
  it('changes the picture for the strikes', () => {
    const frames = spec.strikes.map(({ atMs }) => frameAt(spec.startupMs + atMs));
    expect(new Set(frames).size).toBeGreaterThanOrEqual(Math.min(spec.strikes.length, 5));
  });
});

it.each(classes)('has a picture for every state of the player ($name)', ({ id }) => {
  const states: Partial<Player>[] = [
    {},
    { state: 'hurt', hurtMs: 200 },
    { state: 'defeated' },
    ...[-300, 0, 300].map((vy) => ({ body: { ...world.player.body, vy, grounded: false } })),
    { body: { ...world.player.body, vx: 100 } },
  ];
  for (const state of states) {
    for (let ms = 0; ms < 2000; ms += 37) {
      const moments = { sinceLandingMs: ms, sinceAirJumpMs: ms };
      expectPicture(playerPose({ ...world.player, ...state, stateMs: ms }, id, ms, moments));
    }
  }
});

it('has a picture for every state of an enemy', () => {
  const enemy = world.enemies[0];
  if (!enemy) throw new Error('No enemy');
  const states: EnemyState[] = [
    ...(['idle', 'patrol', 'detect', 'chase', 'windup'] as const),
    ...(['attack', 'recover', 'return', 'hurt', 'defeated'] as const),
  ];
  for (const state of states) {
    for (let ms = 0; ms < 2000; ms += 37) {
      expectPicture(enemyPose({ ...enemy, state, stateMs: ms }, ms));
    }
  }
});

it('takes frame counts, speeds and attack phases from the manifest, so art can be replaced', () => {
  const replaced = createPoses(
    sprites.map((sprite) => {
      if (sprite.id === 'warrior-run') {
        return { ...sprite, frames: ['a', 'b', 'c'], frameRate: 10 };
      }
      if (sprite.id !== 'warrior-slash-1') return sprite;
      return {
        ...sprite,
        frames: ['a', 'b', 'c', 'd'],
        phases: [1, 1, 2] as [number, number, number],
      };
    }),
  );
  const running = { ...world.player, body: { ...world.player.body, vx: 100 } };
  const quiet = { sinceLandingMs: Infinity, sinceAirJumpMs: Infinity };
  const run = [0, 100, 200, 300].map(
    (ms) => replaced.playerPose(running, 'warrior', ms, quiet).frame,
  );
  expect(run).toEqual([0, 1, 2, 0]);
  const spec = specs.find(({ id }) => id === 'warrior-slash-1');
  if (!spec) throw new Error('No attack');
  const frameAt = (elapsedMs: number) =>
    replaced.attackPose({ spec, elapsedMs, strikeIndex: 0, startedStrikes: 0, hitIds: [] }).frame;
  const endMs = attackDurationMs(spec) - 1;
  expect([0, spec.startupMs, spec.startupMs + spec.activeMs, endMs].map(frameAt)).toEqual([
    0, 1, 2, 3,
  ]);
});
