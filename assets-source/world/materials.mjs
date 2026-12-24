// What the things of the town are made of.
import { material } from '../render/paint.mjs';

export const steel = material('171a30 2c3352 4a5577 71809f 9dabc2 c9d4e0 f4f9fc', {
  shine: 0.55,
  ambient: 0.14,
});
export const gold = material('43201c 7d4a1c b57c28 dcab3e f6da78 fff8cc', {
  shine: 0.7,
  ambient: 0.2,
});
export const white = material('5a5a86 8c8cb4 bcbcd8 dfe0f0 f6f6fd ffffff', { ambient: 0.5 });
