import { describe, expect, it } from 'vitest';
import { changeKey, DEFAULT_KEYS, defaultSettings, readSettings } from './settings';

const defaults = defaultSettings(false);

describe('readSettings', () => {
  it('gives back what was saved', () => {
    const saved = {
      ...defaults,
      volumes: { master: 10, music: 0, ambience: 100, sfx: 55 },
      effects: 'low' as const,
      effectOpacity: 40,
      shake: false,
      buttonSize: 120,
      keys: changeKey(DEFAULT_KEYS, 'attack', 0, 'KeyG'),
    };
    expect(readSettings(JSON.stringify(saved), defaults)).toEqual(saved);
  });

  it.each([null, '', '{', '[]', '"text"', 'null', '{"volumes":7,"keys":null}'])(
    'uses the defaults for %j',
    (text) => expect(readSettings(text, defaults)).toEqual(defaults),
  );

  it('replaces only the parts that are wrong', () => {
    const text = JSON.stringify({
      volumes: { master: 900, music: 'loud', sfx: 20.4 },
      effects: 'ultra',
      flashes: false,
      buttonSize: 1,
      effectOpacity: 0,
      keys: { ...DEFAULT_KEYS, attack: ['KeyA', 'KeyJ'] }, // A is already "left"
    });
    expect(readSettings(text, defaults)).toEqual({
      ...defaults,
      volumes: { ...defaults.volumes, master: 100, sfx: 20 },
      flashes: false,
      buttonSize: 80,
      effectOpacity: 30,
    });
  });
});

it('gives actions that are new a free key, and keeps the keys of the player', () => {
  const { up, left, down, right } = DEFAULT_KEYS;
  const saved = { up, left, down, right, attack: ['KeyE', 'KeyJ'] };
  const { keys } = readSettings(JSON.stringify({ keys: saved }), defaults);
  expect(keys).toEqual({ ...DEFAULT_KEYS, attack: ['KeyE', 'KeyJ'], interact: ['KeyQ', 'KeyF'] });
});

it('starts calm for people who asked their device for less motion', () => {
  expect(defaultSettings(true)).toMatchObject({
    shake: false,
    flashes: false,
    reducedMotion: true,
  });
});

describe('changeKey', () => {
  it('changes one key', () => {
    expect(changeKey(DEFAULT_KEYS, 'left', 1, 'KeyQ').left).toEqual(['KeyA', 'KeyQ']);
  });
  it('swaps with the action that had the key, so no action is without one', () => {
    const keys = changeKey(DEFAULT_KEYS, 'attack', 0, 'KeyE');
    expect(keys.attack).toEqual(['KeyE', 'KeyJ']);
    expect(keys.interact).toEqual(['Space', 'KeyF']);
  });
});
