import { defineSkill } from './define';

/** Gathers light, turns three times, then strikes the ground. A first guess, needs playtesting. */
export const cleave = defineSkill('cleave', 'Cleave', {
  ...{ classId: 'warrior', mpCost: 20, cooldownMs: 5000, maxTargets: 6 },
  ...{ castTimeMs: 360, recoveryMs: 300 },
  strikes: [
    [0, 'warrior-cleave', 0.7],
    [120, 'warrior-cleave', 0.7],
    [240, 'warrior-cleave', 0.7],
    [480, 'warrior-cleave-burst', 1.8],
  ],
});

/** Calls a thunderstorm, leaps into the sky and comes down with it. */
export const stormfall = defineSkill('stormfall', 'Stormfall Verdict', {
  ...{ classId: 'warrior', ultimate: true, mpCost: 40, cooldownMs: 12000, maxTargets: 12 },
  ...{ castTimeMs: 1000, recoveryMs: 520 },
  strikes: [
    [0, 'warrior-storm-bolt', 0.6],
    [150, 'warrior-storm-bolt', 0.6],
    [300, 'warrior-storm-bolt', 0.6],
    [590, 'warrior-storm-slam', 4.2],
  ],
});
