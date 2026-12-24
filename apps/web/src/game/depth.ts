/** Drawing order, from back to front. */
export const DEPTH = {
  background: 0,
  decoration: 1,
  terrain: 2,
  /** Darkens the map during a big skill, but not the fighters. */
  dim: 3,
  aura: 4,
  enemy: 5,
  ghost: 6,
  player: 7,
  effect: 8,
  foreground: 9,
  marker: 10,
  number: 11,
  flash: 12,
  debug: 13,
} as const;
