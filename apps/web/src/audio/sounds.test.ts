import { classes, sounds, startContent } from '@astraria/content';
import { createWorld, PLAYER_ID, type GameEvent } from '@astraria/game-rules';
import { soundManifestSchema } from '@astraria/shared';
import { expect, it } from 'vitest';
import { soundFor } from '../game/sound-map';
import { volumeToGain } from './audio-engine';
import { soundUrls } from './sound-files';

const ids = sounds.sounds.map(({ id }) => id);

it('the sound list is valid and has a file for every sound, and no file is unused', () => {
  expect(soundManifestSchema.safeParse(sounds).error).toBeUndefined();
  expect([...soundUrls.keys()].sort()).toEqual([...ids].sort());
});

it.each(classes)('every action of the $name and the map has a sound that exists', (playerClass) => {
  const { kit, map } = createWorld({ ...startContent, playerClass });
  const attacks = [...kit.definition.combo, ...kit.skills.map(({ definition }) => definition)];
  const used = attacks.map(({ id }) =>
    soundFor({ type: 'attack-started', actorId: PLAYER_ID, attackId: id } as GameEvent, kit),
  );
  expect(used).not.toContain(null);
  for (const id of [...used, map.musicCue, map.ambienceCue]) expect(ids).toContain(id);
});

it('volume goes from silent to full', () => {
  expect([0, 50, 100].map(volumeToGain)).toEqual([0, 0.25, 1]);
});
