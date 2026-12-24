/** Drawing order, from back to front. */
export const DEPTH = {
  background: 0,
  decoration: 1,
  terrain: 2,
  /** Darkens the map during a big skill, but not the fighters. */
  dim: 3,
  /** Light of a skill on the ground. */
  groundLight: 4,
  aura: 5,
  enemy: 6,
  ghost: 7,
  player: 8,
  effect: 9,
  mote: 10,
  foreground: 11,
  /** Warnings stay visible in front of every effect. */
  marker: 12,
  number: 13,
  flash: 14,
  debug: 15,
} as const;
