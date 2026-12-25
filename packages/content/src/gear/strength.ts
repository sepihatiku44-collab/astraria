import type { GearSlot, GradeTable, Strength } from '@aetheria/shared';

/** Prototype numbers, to be tuned from play. The chances are shown to players as they are here. */
export const grades: GradeTable = {
  common: { chance: 0.58, share: 1, coins: 3 },
  uncommon: { chance: 0.27, share: 1.25, coins: 6 },
  rare: { chance: 0.11, share: 1.5, coins: 14 },
  epic: { chance: 0.034, share: 1.8, coins: 40 },
  legendary: { chance: 0.006, share: 2.25, coins: 150 },
};

/** What a piece is good at. */
export type Lean = 'might' | 'guard' | 'vigor' | 'luck';
type Shares = Record<Lean, number>;

/** How much a piece is worth, and what of. A costume is only a look. */
const SLOTS: Partial<Record<GearSlot, { first: number; perLevel: number } & Shares>> = {
  weapon: { first: 8, perLevel: 3, might: 1, guard: 0, vigor: 0, luck: 0 },
  offhand: { first: 7, perLevel: 2, might: 0.3, guard: 0.7, vigor: 0, luck: 0 },
  head: { first: 5, perLevel: 2, might: 0, guard: 0.4, vigor: 0.6, luck: 0 },
  body: { first: 6, perLevel: 2.4, might: 0, guard: 0.5, vigor: 0.5, luck: 0 },
  gloves: { first: 4, perLevel: 1.5, might: 0.6, guard: 0, vigor: 0, luck: 0.4 },
  boots: { first: 4, perLevel: 1.5, might: 0, guard: 0.5, vigor: 0.5, luck: 0 },
  'accessory-1': { first: 4, perLevel: 1.6, might: 0.4, guard: 0, vigor: 0.6, luck: 0 },
  'accessory-2': { first: 4, perLevel: 1.6, might: 0, guard: 0, vigor: 0.5, luck: 0.5 },
};
/** So much of it goes to what the piece is good at. */
const LEANS = 0.45;
/** What one point of each costs. The rules compare pieces with nearly the same numbers. */
const COSTS: Shares = { might: 3, guard: 4.5, vigor: 0.35, luck: 200 };

export function commonStrength(slot: GearSlot, level: number, lean: Lean): Strength | null {
  const of = SLOTS[slot];
  if (!of) return null;
  const all = of.first + of.perLevel * level;
  const part = (kind: Lean) =>
    (all * (of[kind] * (1 - LEANS) + (kind === lean ? LEANS : 0))) / COSTS[kind];
  return {
    maxHp: Math.round(part('vigor')),
    power: Math.round(part('might')),
    defense: Math.round(part('guard')),
    criticalChance: Math.round(part('luck') * 1000) / 1000,
  };
}
