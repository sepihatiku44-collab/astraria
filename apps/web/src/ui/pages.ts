import { lazy } from 'react';

/** Pages that need the content of the game. They load together with it, after the title. */
export const loadPlayPage = () => import('./PlayPage');
export const loadCharacterPages = () => import('./characters/CharacterPages');

export const PlayPage = lazy(async () => ({ default: (await loadPlayPage()).PlayPage }));
export const CharacterPages = lazy(async () => ({
  default: (await loadCharacterPages()).CharacterPages,
}));
