import type { EffectsQuality } from '../../settings/settings';

/** How much decoration a fight may use. Damage, warnings and hit areas never change. */
export interface VfxQuality {
  /** Animations at the same time. */
  maxSprites: number;
  /** Small lights at the same time, and the part of them that is really made. */
  maxMotes: number;
  moteShare: number;
  maxGhosts: number;
  /** Cues that are marked as decoration. */
  extras: boolean;
  /** Grass, crystals and butterflies move. */
  livingDecoration: boolean;
}

export const VFX_QUALITY: Record<EffectsQuality, VfxQuality> = {
  low: {
    maxSprites: 24,
    maxMotes: 40,
    moteShare: 0.25,
    maxGhosts: 0,
    extras: false,
    livingDecoration: false,
  },
  medium: {
    maxSprites: 48,
    maxMotes: 130,
    moteShare: 0.6,
    maxGhosts: 5,
    extras: true,
    livingDecoration: true,
  },
  high: {
    maxSprites: 80,
    maxMotes: 280,
    moteShare: 1,
    maxGhosts: 10,
    extras: true,
    livingDecoration: true,
  },
};
