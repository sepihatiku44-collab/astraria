import { defineSkill } from './define';

/** Dashes through everyone with both blades. */
export const twinFang = defineSkill('twin-fang', 'Twin Fang', {
  ...{ classId: 'assassin', mpCost: 18, cooldownMs: 4500, maxTargets: 6, lungeSpeed: 330 },
  ...{ castTimeMs: 220, recoveryMs: 240 },
  strikes: [
    [0, 'assassin-twin-fang', 0.6],
    [90, 'assassin-twin-fang', 0.6],
    [180, 'assassin-twin-fang', 0.6],
    [310, 'assassin-twin-fang', 1.6],
  ],
});

/** Vanishes, cuts from everywhere at once, and lets the cuts bloom. */
export const petalWaltz = defineSkill('petal-waltz', 'Thousand Petal Waltz', {
  ...{ classId: 'assassin', ultimate: true, mpCost: 42, cooldownMs: 12000, maxTargets: 12 },
  ...{ castTimeMs: 900, recoveryMs: 480 },
  strikes: [
    [0, 'assassin-petal-cut', 0.4],
    [100, 'assassin-petal-cut', 0.4],
    [200, 'assassin-petal-cut', 0.4],
    [300, 'assassin-petal-cut', 0.4],
    [400, 'assassin-petal-cut', 0.4],
    [500, 'assassin-petal-cut', 0.4],
    [600, 'assassin-petal-cut', 0.4],
    [700, 'assassin-petal-cut', 0.4],
    [1000, 'assassin-petal-bloom', 3.2],
  ],
});
