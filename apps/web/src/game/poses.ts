import { attackMs, directionOf, type Monster, type Player } from '@aetheria/game-rules';

/** Which picture shows someone, and which of its frames. null = plays with the time. */
export interface Pose {
  pictureId: string;
  frame: number | null;
}

/** How many frames of an attack come before it hits, and how many it has. */
const ATTACK_CLIPS: Record<string, { clip: string; before: number; all: number }> = {
  'sword-swing': { clip: 'swing', before: 2, all: 6 },
  'crescent-strike': { clip: 'crescent', before: 4, all: 10 },
};
const DEFEATED_FRAME_MS = 140;

const last = (count: number, frame: number) => Math.min(count - 1, Math.max(0, Math.floor(frame)));

export function playerPose(
  { facing, attack, walking, hurtMs, defeatedMs }: Player,
  heroId: string,
): Pose {
  const pose = (clip: string, frame: number | null): Pose => ({
    pictureId: `${heroId}-${clip}-${directionOf(facing)}`,
    frame,
  });
  if (defeatedMs !== null) return pose('defeated', last(4, defeatedMs / DEFEATED_FRAME_MS));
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

const MELT_FRAMES = 5;
const MELT_FRAME_MS = 70;
/** After this a defeated monster is gone. */
export const MELT_MS = MELT_FRAMES * MELT_FRAME_MS;

export function monsterPose({ definition, facing, state, stateMs }: Monster): Pose {
  const pose = (clip: string, frame: number | null): Pose => ({
    pictureId: `${definition.id}-${clip}-${directionOf(facing)}`,
    frame,
  });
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
    case 'leap':
      return pose('leap', stateMs < definition.attack.leapMs / 2 ? 0 : 1);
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
  if (state !== 'leap') return 0;
  return 30 * Math.sin(Math.PI * Math.min(1, stateMs / definition.attack.leapMs));
}
