import type { CSSProperties } from 'react';
import type { HudSkill } from '../game/hud-store';

/** The part of a cooldown that is left, for the shade over a button. */
export const cooldownStyle = ({
  remainingMs,
  cooldownMs,
}: Pick<HudSkill, 'remainingMs' | 'cooldownMs'>) =>
  ({ '--cooldown': `${(remainingMs / cooldownMs) * 100}%` }) as CSSProperties;
