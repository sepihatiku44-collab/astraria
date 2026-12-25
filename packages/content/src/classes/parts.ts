import type { SkillDefinition } from '@aetheria/shared';

/** What most attacks from far away have in common. */
export const far = { reach: 0, arc: 360, knockback: 0, lunge: 0 } as const;

/** Only helps its user. */
export const helps = {
  ...far,
  ...{ coefficient: 0, maxTargets: 0 },
} satisfies Partial<SkillDefinition>;
