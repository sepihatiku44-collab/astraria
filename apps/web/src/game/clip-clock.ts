import type { Direction } from '@aetheria/game-rules';

/** What someone is doing. frame: null = the clip plays with the time. */
export interface Pose {
  clip: string;
  direction: Direction;
  frame: number | null;
}

/** One frame of one clip, seen from one side. */
export interface Moment {
  clip: string;
  direction: Direction;
  frame: number;
}

/**
 * The time of one figure. All its layers show the same moment, so a sword can never be one frame
 * behind the hand that holds it.
 */
export class ClipClock {
  private clip = '';
  private ms = 0;

  tick(
    { clip, direction, frame }: Pose,
    { frames, frameRate }: { frames: number; frameRate: number | null },
    deltaMs: number,
  ): Moment {
    // Turning goes on with the same step, another clip begins at its start
    this.ms = clip === this.clip ? this.ms + deltaMs : 0;
    this.clip = clip;
    const playing = Math.floor((this.ms / 1000) * (frameRate ?? 0)) % frames;
    return { clip, direction, frame: Math.min(frame ?? playing, frames - 1) };
  }
}
