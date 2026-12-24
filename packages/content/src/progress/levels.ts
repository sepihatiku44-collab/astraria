import type { LevelCurve } from '@aetheria/shared';

/** Up to level 15, the cap of the first version. Prototype numbers, to be tuned from play. */
export const levels: LevelCurve = {
  toNext: [40, 75, 120, 180, 255, 345, 450, 575, 720, 885, 1070, 1280, 1520, 1790],
  growth: { maxHp: 14, power: 2, defense: 1 },
};
