import { z } from 'zod';

/** How a hero grows. All numbers of levels are here and nowhere else. */
export const levelCurveSchema = z.strictObject({
  /** Base EXP from each level to the next, beginning at level 1. After the last one nobody grows. */
  toNext: z.array(z.int().positive()).min(1),
  /** Added with every level. */
  growth: z.strictObject({
    maxHp: z.int().min(0),
    power: z.number().min(0),
    defense: z.number().min(0),
  }),
});
export type LevelCurve = z.infer<typeof levelCurveSchema>;
