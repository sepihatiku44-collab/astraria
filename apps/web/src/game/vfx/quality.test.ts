import { describe, expect, it } from 'vitest';
import { AutoQuality, VFX_QUALITY } from './quality';

function run(quality: AutoQuality, seconds: number, fps: number) {
  for (let i = 0; i < seconds * fps; i++) quality.addFrame(1000 / fps);
  return quality.level;
}

describe('AutoQuality', () => {
  it('keeps everything on a fast device', () => {
    expect(run(new AutoQuality(), 60, 60)).toBe('high');
  });

  it('goes down one step at a time on a slow device, and stays there', () => {
    const quality = new AutoQuality();
    expect(run(quality, 7, 30)).toBe('medium');
    expect(run(quality, 7, 30)).toBe('low');
    expect(run(quality, 30, 20)).toBe('low');
    expect(run(quality, 30, 60)).toBe('low'); // no jumping up and down
  });

  it('ignores a sleeping tab', () => {
    const quality = new AutoQuality();
    for (let i = 0; i < 20; i++) {
      quality.addFrame(5000);
      run(quality, 1, 60);
    }
    expect(quality.level).toBe('high');
  });
});

it('a lower quality never allows more', () => {
  const { low, medium, high } = VFX_QUALITY;
  for (const key of ['maxSprites', 'maxMotes', 'moteShare', 'maxGhosts'] as const) {
    expect(low[key]).toBeLessThan(medium[key]);
    expect(medium[key]).toBeLessThan(high[key]);
  }
});
