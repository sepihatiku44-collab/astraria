import type { EffectsQuality } from '../../settings/settings';

/** How much decoration a fight may use. Damage, warnings and hit areas never change. */
export interface VfxQuality {
  /** Animations at the same time. */
  maxSprites: number;
  /** Small lights at the same time, and the part of them that is really made. */
  maxMotes: number;
  moteShare: number;
  /** Layers that only decorate. */
  extras: boolean;
  /** Petals and lights in the air. */
  livingDecoration: boolean;
}

type Level = Exclude<EffectsQuality, 'auto'>;

export const VFX_QUALITY: Record<Level, VfxQuality> = {
  low: {
    maxSprites: 24,
    maxMotes: 40,
    moteShare: 0.25,
    extras: false,
    livingDecoration: false,
  },
  medium: {
    maxSprites: 48,
    maxMotes: 130,
    moteShare: 0.6,
    extras: true,
    livingDecoration: true,
  },
  high: {
    maxSprites: 80,
    maxMotes: 280,
    moteShare: 1,
    extras: true,
    livingDecoration: true,
  },
};

/** So many frames are looked at together. About three seconds. */
const WINDOW = 180;
/** A longer average than this is slower than 45 frames per second. */
const TOO_SLOW_MS = 1000 / 45;
/** Such a gap is a sleeping tab or a download, not a slow phone. */
const PAUSE_MS = 250;

/** For "Automatic": begins with everything, and goes one step down when the device is too slow. */
export class AutoQuality {
  private readonly levels: Level[] = ['high', 'medium', 'low'];
  private frames = 0;
  private totalMs = 0;

  get level(): Level {
    return this.levels[0] ?? 'low';
  }

  addFrame(deltaMs: number) {
    if (deltaMs > PAUSE_MS) return;
    this.frames++;
    this.totalMs += deltaMs;
    if (this.frames < WINDOW) return;
    if (this.totalMs / this.frames > TOO_SLOW_MS && this.levels.length > 1) this.levels.shift();
    this.frames = 0;
    this.totalMs = 0;
  }
}
