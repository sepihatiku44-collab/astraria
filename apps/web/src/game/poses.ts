import { attackMs, directionOf, type Monster, type Player } from '@aetheria/game-rules';
import type { Pose } from './clip-clock';

const uses = (clip: string, ...skillIds: string[]) =>
  Object.fromEntries(skillIds.map((id) => [id, { clip, before: 2, all: 6 }]));

/** How many frames of an attack come before it hits, and how many it has. */
const ATTACK_CLIPS: Record<string, { clip: string; before: number; all: number }> = {
  'sword-swing': { clip: 'swing', before: 2, all: 6 },
  'crescent-strike': { clip: 'crescent', before: 4, all: 10 },
  'shield-bash': { clip: 'bash', before: 2, all: 6 },
  'dawn-rally': { clip: 'rally', before: 2, all: 6 },
  'lumen-nova': { clip: 'nova', before: 5, all: 9 },
  bulwark: { clip: 'brace', before: 2, all: 6 },
  // The Acolyte and the Apprentice point with a staff, or call something down
  ...uses('cast', 'glimmer', 'lumen-bolt', 'thorn-garden', 'star-dart', 'ember-orb'),
  ...uses('cast', 'arc-lightning'),
  ...uses('rally', 'mending-bloom', 'sanctuary-pulse', 'dawnfall', 'frost-ring', 'star-veil'),
  ...uses('rally', 'falling-star', 'falcon-eye'),
  ...uses('shoot', 'quick-shot', 'piercing-shot', 'feather-fan', 'falcon-rain'),
  ...uses('brace', 'snare-trap'),
};
const DASH_FRAME_MS = 80;
const DEFEATED_FRAME_MS = 140;

const last = (count: number, frame: number) => Math.min(count - 1, Math.max(0, Math.floor(frame)));

export function playerPose({ facing, attack, dash, walking, hurtMs, defeatedMs }: Player): Pose {
  const direction = directionOf(facing);
  const pose = (clip: string, frame: number | null): Pose => ({ clip, direction, frame });
  if (defeatedMs !== null) return pose('defeated', last(4, defeatedMs / DEFEATED_FRAME_MS));
  if (dash) return pose('dash', last(3, dash.ageMs / DASH_FRAME_MS));
  if (attack) {
    const { startupMs } = attack.skill;
    const { clip, before, all } = ATTACK_CLIPS[attack.skill.id] ?? {
      clip: 'swing',
      before: 2,
      all: 6,
    };
    if (attack.ageMs < startupMs) {
      return pose(clip, last(before, (attack.ageMs / startupMs) * before));
    }
    const share = (attack.ageMs - startupMs) / (attackMs(attack.skill) - startupMs);
    return pose(clip, before + last(all - before, share * (all - before)));
  }
  if (hurtMs > 0) return pose('hurt', 0);
  return pose(walking ? 'walk' : 'idle', null);
}

const GALLOP_FRAME_MS = 60;
const MELT_FRAMES = 5;
const MELT_FRAME_MS = 70;
/** After this a defeated monster is gone. */
export const MELT_MS = MELT_FRAMES * MELT_FRAME_MS;

export function monsterPose({ definition, facing, state, stateMs }: Monster): Pose {
  const direction = directionOf(facing);
  const pose = (clip: string, frame: number | null): Pose => ({ clip, direction, frame });
  switch (state) {
    case 'idle':
    case 'alert':
      return pose('idle', null);
    case 'patrol':
    case 'chase':
    case 'return':
      return pose('hop', null);
    case 'windup':
      return pose('windup', last(4, (stateMs / definition.attack.windupMs) * 4));
    case 'strike': {
      const { kind, strikeMs } = definition.attack;
      if (kind === 'charge') return pose('leap', Math.floor(stateMs / GALLOP_FRAME_MS) % 4);
      return pose('leap', stateMs < strikeMs / 2 ? 0 : 1);
    }
    case 'recover':
      // Flat from the landing, then slowly round again
      return stateMs < 160 ? pose('windup', 3) : pose('idle', null);
    case 'stunned':
      return pose('hurt', 0);
    case 'dead':
      return pose('defeated', last(MELT_FRAMES, stateMs / MELT_FRAME_MS));
  }
}

/** How high above the ground a leaping monster is drawn. */
export function leapHeight({ state, stateMs, definition }: Monster): number {
  if (state === 'alert') return 9 * Math.sin(Math.PI * Math.min(1, stateMs / 260));
  if (state !== 'strike' || definition.attack.kind !== 'leap') return 0;
  return 30 * Math.sin(Math.PI * Math.min(1, stateMs / definition.attack.strikeMs));
}
