import type { VfxDefinition } from '@astraria/shared';
import { archerVfx } from './archer';
import { assassinVfx } from './assassin';
import { mageVfx } from './mage';
import { priestVfx } from './priest';
import { warriorVfx } from './warrior';

/** The effects of each class ID. A new skill needs an entry here and no new code. */
export const vfx: Record<string, readonly VfxDefinition[]> = {
  warrior: warriorVfx,
  mage: mageVfx,
  assassin: assassinVfx,
  archer: archerVfx,
  priest: priestVfx,
};
