import type { ComboHit } from '@astraria/shared';

type HitOptions = Pick<
  ComboHit,
  'startupMs' | 'recoveryMs' | 'cancelFromMs' | 'damageCoefficient' | 'maxTargets' | 'lungeSpeed'
> & { hitboxId?: string; sfxId: string };

/** The picture and the effect of a combo hit have the same ID as the hit. */
export const comboHit = (id: string, { hitboxId = id, ...options }: HitOptions): ComboHit => ({
  id,
  animationId: id,
  vfxId: id,
  hitboxId,
  ...options,
});

/** Everyone has the same size and jumps equally high, so every map works for every class. */
export const heroBody = { width: 20, height: 48 };
export const heroMovement = (runSpeed: number) => ({
  runSpeed,
  acceleration: runSpeed * 8.3,
  friction: 1300,
  airAcceleration: 700,
  jumpSpeed: 375,
  airJumps: 1,
  airJumpSpeed: 340,
});
