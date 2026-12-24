import type { CSSProperties } from 'react';

interface Cooldown {
  cooldownMs: number;
  remainingMs: number;
}

/** Gives the style sheet the part of the button that is still dark. */
export function cooldownStyle(skill: Cooldown | undefined): CSSProperties {
  const share = skill && skill.cooldownMs > 0 ? skill.remainingMs / skill.cooldownMs : 0;
  return { '--cooldown': `${share * 100}%` } as CSSProperties;
}
