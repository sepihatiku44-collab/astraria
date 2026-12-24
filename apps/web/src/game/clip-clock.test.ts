import { expect, it } from 'vitest';
import { ClipClock } from './clip-clock';

const walk = { frames: 4, frameRate: 10 };
const pose = (clip: string, direction: 's' | 'e' = 's', frame: number | null = null) => ({
  ...{ clip, direction, frame },
});

it('plays a clip with the time, over and over', () => {
  const clock = new ClipClock();
  const frames = Array.from({ length: 9 }, () => clock.tick(pose('walk'), walk, 50).frame);
  expect(frames).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 0]);
});

it('goes on when the figure turns, and starts again with another clip', () => {
  const clock = new ClipClock();
  clock.tick(pose('walk'), walk, 0);
  clock.tick(pose('walk'), walk, 210);
  expect(clock.tick(pose('walk', 'e'), walk, 0)).toEqual({
    clip: 'walk',
    direction: 'e',
    frame: 2,
  });
  expect(clock.tick(pose('idle', 'e'), walk, 300).frame).toBe(0);
});

it('shows the frame that the rules ask for, and never one that does not exist', () => {
  const clock = new ClipClock();
  const swing = { frames: 6, frameRate: null };
  expect(clock.tick(pose('swing', 's', 4), swing, 999).frame).toBe(4);
  expect(clock.tick(pose('swing', 's', 9), swing, 999).frame).toBe(5);
});
