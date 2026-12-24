/** Drawing order, from back to front. */
export const DEPTH = {
  background: 0,
  decoration: 1,
  terrain: 2,
  enemy: 3,
  player: 4,
  effect: 5,
  foreground: 6,
  marker: 7,
  number: 8,
  debug: 9,
} as const;
