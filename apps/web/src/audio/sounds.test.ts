import { sounds, startContent } from '@aetheria/content';
import { soundManifestSchema } from '@aetheria/shared';
import { expect, it } from 'vitest';
import { volumeToGain } from './audio-engine';
import { soundUrls } from './sound-files';

const ids: string[] = sounds.sounds.map(({ id }) => id);

it('the sound list is valid and has a file for every sound, and no file is unused', () => {
  expect(soundManifestSchema.safeParse(sounds).error).toBeUndefined();
  expect([...soundUrls.keys()].sort()).toEqual([...ids].sort());
});

it('every skill and every sound that the game asks for exists', () => {
  const files = import.meta.glob<string>('../game/*.ts', {
    ...{ query: '?raw', import: 'default', eager: true },
  });
  const code = Object.values(files).join('\n');
  const asked = [...code.matchAll(/(?:this\.playAt|audio\.play)\('([a-z-]+)'/g)].map(
    ([, id]) => id,
  );
  const loops = [...code.matchAll(/setLoop\('\w+', '([a-z-]+)'/g)].map(([, id]) => id);
  expect(asked.length).toBeGreaterThan(8);
  expect(loops).toHaveLength(1);
  // Chosen by the kind of monster, or named by the content
  asked.push('splash', 'enemy-defeated', 'jump', 'snort');
  const { maps, items } = startContent;
  asked.push(...maps.map(({ ambienceId }) => ambienceId));
  asked.push(...items.flatMap(({ use }) => use?.sfxId ?? []));
  const skills = startContent.heroes.flatMap((hero) =>
    [hero.basicAttack, hero.dash, ...hero.skills].map(({ sfxId }) => sfxId),
  );
  for (const id of [...asked, ...loops, ...skills]) expect(ids).toContain(id);
});

it('volume goes from silent to full', () => {
  expect([0, 50, 100].map(volumeToGain)).toEqual([0, 0.25, 1]);
});
