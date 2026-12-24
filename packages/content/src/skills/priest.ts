import { defineSkill } from './define';

/** Waves of light. Hurts enemies and heals a little. */
export const radiantPulse = defineSkill('radiant-pulse', 'Radiant Pulse', {
  ...{ classId: 'priest', mpCost: 24, cooldownMs: 6000, maxTargets: 8, healShare: 0.18 },
  ...{ castTimeMs: 360, recoveryMs: 300 },
  strikes: [
    [0, 'priest-pulse', 0.8],
    [150, 'priest-pulse', 0.8],
    [300, 'priest-pulse-wide', 1.6],
  ],
});

/** A lotus of light grows out of the ground. Its bloom heals and strikes. */
export const lotusSanctuary = defineSkill('lotus-sanctuary', 'Lotus Sanctuary', {
  ...{ classId: 'priest', ultimate: true, mpCost: 50, cooldownMs: 12000, healShare: 0.5 },
  ...{ castTimeMs: 1000, recoveryMs: 520, maxTargets: 12 },
  strikes: [
    [0, 'priest-lotus-light', 0.5],
    [190, 'priest-lotus-light', 0.5],
    [380, 'priest-lotus-light', 0.5],
    [570, 'priest-lotus-light', 0.5],
    [760, 'priest-lotus-light', 0.5],
    [980, 'priest-lotus-bloom', 4.2],
  ],
});
