import { attackDurationMs, type AttackSpec, type Strike } from '@aetheria/game-rules';
import type { VfxCue } from '@aetheria/shared';

export interface TimelineEntry {
  /** Counts from the start of the attack. */
  atMs: number;
  cue: VfxCue;
  /** The strike it belongs to, for places in the area that is hit. */
  strike: Strike | null;
}

/**
 * Puts every cue at its time. The times come from the rules of the attack, so an effect stays with
 * its strike when the timing of a skill changes. Cues for hits are not in it: nobody knows when.
 */
export function buildTimeline(spec: AttackSpec, cues: readonly VfxCue[]): TimelineEntry[] {
  const at = (strike: Strike | undefined): [number, Strike | null][] =>
    strike ? [[spec.startupMs + strike.atMs, strike]] : [];
  const momentsOf = ({ on, strikes }: VfxCue): [number, Strike | null][] => {
    switch (on) {
      case 'start':
        return [[0, null]];
      case 'release':
        return at(spec.strikes[0]);
      case 'last':
        return at(spec.strikes.at(-1));
      case 'end':
        return [[attackDurationMs(spec), spec.strikes.at(-1) ?? null]];
      case 'strike':
        return spec.strikes.filter(({ index }) => strikes?.includes(index) ?? true).flatMap(at);
      case 'hit':
        return [];
    }
  };
  const entries: TimelineEntry[] = [];
  for (const cue of cues) {
    const { times, everyMs } = 'repeat' in cue ? cue.repeat : { times: 1, everyMs: 0 };
    for (const [momentMs, strike] of momentsOf(cue)) {
      for (let i = 0; i < times; i++) {
        entries.push({ atMs: momentMs + cue.delayMs + i * everyMs, cue, strike });
      }
    }
  }
  return entries.sort((a, b) => a.atMs - b.atMs);
}
