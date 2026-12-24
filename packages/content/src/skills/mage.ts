import { defineSkill } from './define';

/** Ice grows out of the ground in rings, holds everyone, and breaks. */
export const frostRing = defineSkill('frost-ring', 'Frost Ring', {
  ...{ classId: 'mage', mpCost: 26, cooldownMs: 6000, maxTargets: 8 },
  ...{ castTimeMs: 340, recoveryMs: 300 },
  strikes: [
    [0, 'mage-frost', 0.7],
    [170, 'mage-frost-wide', 0.7],
    [500, 'mage-frost-shatter', 2],
  ],
});

/** Opens a gate in the sky. Meteors fall, then a whole star. */
export const fallingStar = defineSkill('falling-star', 'Starfall Cataclysm', {
  ...{ classId: 'mage', ultimate: true, mpCost: 55, cooldownMs: 12000, maxTargets: 12 },
  ...{ castTimeMs: 1100, recoveryMs: 480 },
  strikes: [
    [0, 'mage-meteor', 0.6],
    [150, 'mage-meteor', 0.6],
    [300, 'mage-meteor', 0.6],
    [580, 'mage-star', 4.4],
  ],
});
