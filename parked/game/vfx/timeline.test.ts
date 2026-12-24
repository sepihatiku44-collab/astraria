import { hitboxes, stormfall, vfx } from '@aetheria/content';
import { attackDurationMs, specFromSkill } from '@aetheria/game-rules';
import type { VfxCue } from '@aetheria/shared';
import { describe, expect, it } from 'vitest';
import { buildTimeline } from './timeline';

const spec = specFromSkill(stormfall, hitboxes);
const shake = (part: Partial<VfxCue>): VfxCue =>
  ({
    ...{ kind: 'shake', on: 'start', strikes: null, delayMs: 0, extra: false, size: 1, forMs: 10 },
    ...part,
  }) as VfxCue;
const times = (part: Partial<VfxCue>) => buildTimeline(spec, [shake(part)]).map(({ atMs }) => atMs);

describe('buildTimeline', () => {
  it('takes the time of every moment from the rules', () => {
    expect(times({ on: 'start' })).toEqual([0]);
    expect(times({ on: 'release' })).toEqual([1000]);
    expect(times({ on: 'strike' })).toEqual([1000, 1150, 1300, 1590]);
    expect(times({ on: 'strike', strikes: [1, 3], delayMs: 20 })).toEqual([1170, 1610]);
    expect(times({ on: 'last' })).toEqual([1590]);
    expect(times({ on: 'end' })).toEqual([attackDurationMs(spec)]);
  });

  it('leaves hits out, because nobody knows when they happen', () => {
    expect(times({ on: 'hit' })).toEqual([]);
  });

  it('moves with the skill when its timing changes', () => {
    const slower = specFromSkill({ ...stormfall, castTimeMs: 1400 }, hitboxes);
    expect(buildTimeline(slower, [shake({ on: 'last' })])[0]?.atMs).toBe(1990);
  });

  it('is in order, and an ultimate is over soon after its last blow', () => {
    for (const definition of Object.values(vfx).flat()) {
      const list = buildTimeline(spec, definition.cues).map(({ atMs }) => atMs);
      expect(list).toEqual([...list].sort((a, b) => a - b));
      expect(list.at(-1), definition.id).toBeLessThan(attackDurationMs(spec) + 2500);
    }
  });
});
