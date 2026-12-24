import type { SkillDefinition } from '@astraria/shared';

interface SkillOptions extends Pick<
  SkillDefinition,
  'classId' | 'mpCost' | 'cooldownMs' | 'castTimeMs' | 'recoveryMs' | 'maxTargets'
> {
  /** Milliseconds after the cast, hitbox and damage of each strike. The first one is at 0. */
  strikes: [atMs: 0, hitboxId: string, damage: number][] | [number, string, number][];
  ultimate?: boolean;
  lungeSpeed?: number;
  healShare?: number;
}

/**
 * A skill that protects its user while it runs. Its picture is "<class>-<skill>", its effects and
 * its sound have the ID of the skill.
 */
export function defineSkill(id: string, name: string, options: SkillOptions): SkillDefinition {
  const { strikes, ultimate = false, lungeSpeed = 0, healShare = 0, ...rest } = options;
  const [first, ...more] = strikes;
  if (first?.[0] !== 0) throw new Error(`The first strike of "${id}" must be at 0`);
  return {
    id,
    name,
    ultimate,
    unlockLevel: 1,
    ...rest,
    hitboxId: first[1],
    damageCoefficient: first[2],
    followUps: more.map(([atMs, hitboxId, damageCoefficient]) => ({
      atMs,
      hitboxId,
      damageCoefficient,
    })),
    protectsUser: true,
    lungeSpeed,
    healShare,
    statusEffectIds: [],
    animationId: `${options.classId}-${id}`,
    vfxId: id,
    sfxId: id,
  };
}
