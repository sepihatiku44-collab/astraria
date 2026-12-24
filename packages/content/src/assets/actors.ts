import type { AssetManifest } from '@astraria/shared';
import { animation, still } from './define';

const CENTER = { x: 0.5, y: 0.5 };
const MOSSLING_FOOT = { x: 0.5, y: 45 / 50 };

const mossling = (name: string, frames: number, frameRate: number) =>
  animation(`mossling-${name}`, 66, 50, frames, frameRate, MOSSLING_FOOT);

/** Mossling, warnings and damage numbers. */
export const actorAssets: AssetManifest = {
  id: 'actors',
  version: 1,
  license: {
    status: 'original',
    author: 'Astraria project',
    source: 'assets-source/actors.px.js',
  },
  sprites: [
    mossling('idle', 4, 4),
    mossling('walk', 6, 9),
    mossling('detect', 2, 6),
    mossling('windup', 2, 5),
    {
      ...mossling('attack', 2, 9),
      hitboxes: { 'mossling-headbutt': { x: 0, y: -24, width: 22, height: 22 } },
    },
    mossling('recover', 2, 3),
    mossling('hurt', 2, 7),
    mossling('defeated', 4, 7),
    animation('dust', 32, 14, 4, 16),
    still('notice', 5, 10),
    still('danger', 13, 12),
    ...['digit', 'digit-critical', 'digit-hurt', 'digit-heal'].flatMap((style) =>
      Array.from({ length: 10 }, (_, value) => still(`${style}-${value}`, 7, 9, CENTER)),
    ),
    still('digit-heal-plus', 7, 9, CENTER),
  ],
};
