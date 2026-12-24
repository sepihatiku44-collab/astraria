import type { SoundAsset, SoundManifest } from '@aetheria/shared';

const sfx = (id: string, volume: number): SoundAsset => ({
  id,
  category: 'sfx',
  volume,
  loop: null,
});

/** All sounds are made by code in assets-source/audio. "npm run audio" builds the files. */
export const sounds: SoundManifest = {
  id: 'sounds',
  version: 1,
  license: {
    status: 'original',
    author: 'Aetheria project',
    source: 'assets-source/audio',
    stage: 'placeholder',
  },
  sounds: [
    { id: 'harbor-theme', category: 'music', volume: 0.45, loop: { start: 0.5, end: 32.5 } },
    { id: 'harbor-waves', category: 'ambience', volume: 0.5, loop: { start: 0.5, end: 16.5 } },
    { id: 'meadow-wind', category: 'ambience', volume: 0.45, loop: { start: 0.5, end: 16.5 } },
    sfx('crescent-strike', 0.95),
    sfx('bulwark', 0.8),
    sfx('shield-bash', 0.8),
    sfx('dawn-rally', 0.8),
    sfx('lumen-nova', 1),
    sfx('dash', 0.55),
    ...['level-up', 'quest-step', 'quest-done', 'drink', 'coin', 'snort'].map((id) => sfx(id, 0.8)),
    sfx('splash', 0.5),
    sfx('respawn', 0.6),
    sfx('slash-1', 0.5),
    sfx('slash-2', 0.5),
    sfx('slash-3', 0.6),
    sfx('hit', 0.6),
    sfx('hit-heavy', 0.8),
    sfx('hurt', 0.7),
    sfx('jump', 0.4),
    sfx('air-jump', 0.5),
    sfx('land', 0.4),
    sfx('step', 0.18),
    sfx('notice', 0.4),
    sfx('enemy-attack', 0.5),
    sfx('enemy-defeated', 0.6),
    sfx('player-defeated', 0.7),
    sfx('talk', 0.35),
    sfx('refused', 0.4),
    sfx('click', 0.4),
  ],
};
