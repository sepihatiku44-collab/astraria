/** Drawing order, from back to front. */
export const DEPTH = {
  water: 0,
  ground: 1,
  /** Darkens the ground during a big skill, but not the fighters. */
  dim: 2,
  /** Light and marks on the ground. */
  groundLight: 3,
  /** The warning where an attack will land. */
  warning: 4,
  shadow: 5,
  /** Everything that stands: 100 + its y. Who stands lower on the screen is nearer. */
  standing: 100,
  effect: 20_000,
  mote: 20_001,
  /** The edge of a warning stays visible in front of every effect. */
  warningEdge: 20_002,
  marker: 20_003,
  number: 20_004,
  flash: 20_005,
  debug: 20_006,
} as const;

export const standingDepth = (y: number) => DEPTH.standing + y;
