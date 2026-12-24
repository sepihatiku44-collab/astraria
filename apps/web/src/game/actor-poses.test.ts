import { actorAssets, cleave, hitboxes, mossling, sunleafMeadow, warrior } from '@astraria/content';
import {
  attackDurationMs,
  createWorld,
  specFromComboHit,
  specFromSkill,
  type EnemyState,
  type Player,
} from '@astraria/game-rules';
import { describe, expect, it } from 'vitest';
import { attackPose, enemyPose, playerPose, type Pose } from './actor-poses';

const world = createWorld({
  map: sunleafMeadow,
  playerClass: warrior,
  skills: [cleave],
  hitboxes,
  enemies: [mossling],
});
const frameCounts = new Map(actorAssets.sprites.map(({ id, frames }) => [id, frames.length]));
const expectPicture = ({ spriteId, frame }: Pose) => {
  expect(frameCounts.has(spriteId), spriteId).toBe(true);
  expect(frame).toBeGreaterThanOrEqual(0);
  expect(frame).toBeLessThan(frameCounts.get(spriteId) as number);
};

const specs = [
  ...warrior.combo.map((hit) => specFromComboHit(hit, hitboxes)),
  specFromSkill(cleave, hitboxes),
];

describe.each(specs)('attack $id', (spec) => {
  const frameAt = (elapsedMs: number) =>
    attackPose({ spec, elapsedMs, strikeIndex: 0, hitIds: [] }).frame;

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

  it('changes the picture for every strike', () => {
    const frames = spec.strikes.map(({ atMs }) => frameAt(spec.startupMs + atMs));
    expect(new Set(frames).size).toBe(spec.strikes.length);
  });

  it('has a sword trail', () => expect(frameCounts.has(spec.vfxId)).toBe(true));
});

it('has a picture for every state of the player', () => {
  const states: Partial<Player>[] = [
    {},
    { state: 'hurt', hurtMs: 200 },
    { state: 'defeated' },
    ...[-300, 0, 300].map((vy) => ({ body: { ...world.player.body, vy, grounded: false } })),
    { body: { ...world.player.body, vx: 100 } },
  ];
  for (const state of states) {
    for (let ms = 0; ms < 2000; ms += 37) {
      expectPicture(playerPose({ ...world.player, ...state, stateMs: ms }, ms, ms));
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
