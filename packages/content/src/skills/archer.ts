import { defineSkill } from './define';

/** One arrow with the force of a storm. Goes through everyone in a line. */
export const piercingArrow = defineSkill('piercing-arrow', 'Piercing Arrow', {
  ...{ classId: 'archer', mpCost: 20, cooldownMs: 5000, maxTargets: 8 },
  ...{ castTimeMs: 480, recoveryMs: 320 },
  strikes: [
    [0, 'archer-beam', 1.7],
    [90, 'archer-beam', 1.7],
  ],
});

/** Calls the spirit falcon. Its feathers rain down as arrows, then it dives. */
export const spiritFalcon = defineSkill('spirit-falcon', 'Spirit Falcon', {
  ...{ classId: 'archer', ultimate: true, mpCost: 42, cooldownMs: 12000, maxTargets: 12 },
  ...{ castTimeMs: 900, recoveryMs: 480 },
  strikes: [
    [0, 'archer-arrow-rain', 0.45],
    [120, 'archer-arrow-rain', 0.45],
    [240, 'archer-arrow-rain', 0.45],
    [360, 'archer-arrow-rain', 0.45],
    [480, 'archer-arrow-rain', 0.45],
    [600, 'archer-arrow-rain', 0.45],
    [1000, 'archer-falcon-dive', 3.6],
  ],
});
