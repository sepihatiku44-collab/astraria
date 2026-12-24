import type { AssetManifest } from '@astraria/shared';
import { animation, still } from './define';

const CENTER = { x: 0.5, y: 0.5 };
const WARRIOR_FOOT = { x: 0.5, y: 85 / 90 };
const MOSSLING_FOOT = { x: 0.5, y: 45 / 50 };

const warrior = (name: string, frames: number, frameRate: number) =>
  animation(`warrior-${name}`, 130, 90, frames, frameRate, WARRIOR_FOOT);
const warriorPose = (name: string) => still(`warrior-${name}`, 130, 90, WARRIOR_FOOT);
const mossling = (name: string, frames: number, frameRate: number) =>
  animation(`mossling-${name}`, 66, 50, frames, frameRate, MOSSLING_FOOT);

/**
 * Vanguard, Mossling, combat effects and HUD pictures. The first version of this art, may change.
 * Attacks do not use frameRate: their frames follow the phases of the attack, see actor-poses.ts.
 */
export const actorAssets: AssetManifest = {
  id: 'actors',
  version: 1,
  license: {
    status: 'original',
    author: 'Astraria project',
    source: 'assets-source/actors.px.js',
  },
  sprites: [
    warrior('idle', 4, 5),
    warrior('run', 8, 14),
    warriorPose('jump'),
    warriorPose('apex'),
    warriorPose('fall'),
    warriorPose('land'),
    warrior('slash-1', 5, 15),
    warrior('slash-2', 5, 15),
    warrior('slash-3', 6, 12),
    warrior('cleave', 8, 8),
    warrior('hurt', 2, 8),
    warrior('defeated', 4, 6),
    mossling('idle', 4, 4),
    mossling('walk', 6, 9),
    mossling('detect', 2, 6),
    mossling('windup', 2, 5),
    mossling('attack', 2, 9),
    mossling('recover', 2, 3),
    mossling('hurt', 2, 7),
    mossling('defeated', 4, 7),
    animation('slash-1', 136, 128, 4, 22, CENTER),
    animation('slash-2', 136, 128, 4, 22, CENTER),
    animation('slash-3', 136, 128, 4, 22, CENTER),
    animation('cleave', 216, 88, 8, 22, CENTER),
    animation('burst', 232, 152, 9, 18, { x: 0.5, y: 132 / 152 }),
    animation('circle', 136, 40, 6, 14, CENTER),
    animation('rays', 96, 112, 6, 14, { x: 0.5, y: 100 / 112 }),
    animation('crest', 58, 66, 5, 14, CENTER),
    animation('mote-gold', 5, 5, 3, 10, CENTER),
    animation('mote-blue', 5, 5, 3, 10, CENTER),
    animation('impact', 40, 40, 4, 24, CENTER),
    animation('dust', 32, 14, 4, 16),
    still('notice', 5, 10),
    still('danger', 13, 12),
    ...['digit', 'digit-critical', 'digit-hurt'].flatMap((style) =>
      Array.from({ length: 10 }, (_, value) => still(`${style}-${value}`, 7, 9, CENTER)),
    ),
    still('portrait', 34, 34),
    still('icon-attack', 28, 28),
    still('icon-cleave', 26, 26),
    still('icon-jump', 28, 28),
  ],
};
