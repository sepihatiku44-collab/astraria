import type { CSSProperties } from 'react';

interface Cooldown {
  cooldownMs: number;
  remainingMs: number;
}

/** Gives the style sheet the part of the button that is still dark. */
export function cooldownStyle(skill: Cooldown | undefined): CSSProperties {
  return shareStyle(skill && skill.cooldownMs > 0 ? skill.remainingMs / skill.cooldownMs : 0);
}

export const shareStyle = (share: number) => ({ '--cooldown': `${share * 100}%` }) as CSSProperties;
