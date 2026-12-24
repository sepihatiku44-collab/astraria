// Pieces that short sounds are put together from.
import { band, fade, make, mix, noiseSource, pitch, silence, tone, whoosh } from './synth.mjs';

/** A struck piece of metal: tones that do not fit together. */
export const metal = (high, time, half) =>
  tone(
    time,
    () => high,
    [
      [1, 0.4],
      [1.48, 0.3],
      [2.14, 0.22],
      [2.93, 0.14],
      [4.1, 0.08],
    ],
    (t) => fade(t, time, 0.001, half),
  );
/** A blow to something heavy. */
export const thump = (from, to, time, half) =>
  tone(
    time,
    (t) => to + (from - to) * Math.exp(-t * 30),
    [
      [1, 1],
      [2, 0.2],
    ],
    (t) => fade(t, time, 0.002, half),
  );
export const crackle = (time, half, middle, seed) => {
  const noise = noiseSource(seed);
  return band(
    make(time, (t) => noise() * fade(t, time, 0.001, half)),
    () => middle,
    0.8,
  );
};
export const chime = (notes, gap, time, half) => {
  const out = silence(time + gap * notes.length);
  notes.forEach((midi, n) =>
    mix(
      out,
      tone(
        time,
        () => pitch(midi),
        [
          [1, 0.6],
          [2, 0.18],
          [3.01, 0.08],
        ],
        (t) => fade(t, time, 0.003, half),
      ),
      n * gap,
      0.6,
    ),
  );
  return out;
};
export const layers = (time, ...parts) => {
  const out = silence(time);
  for (const [sound, at, gain] of parts) mix(out, sound, at, gain);
  return out;
};

export const slash = (from, to, time, high, seed) =>
  layers(
    time + 0.12,
    [whoosh(time, { from, to, width: 0.55, seed }), 0, 1],
    [metal(high, 0.16, 0.03), time * 0.3, 0.1],
  );

/** Thunder: a crack as sharp as a whip, then a long rumble. */
export const thunder = (time, seed) => {
  const noise = noiseSource(seed);
  const low = noiseSource(seed + 50);
  const crack = make(
    0.3,
    (t) => noise() * (fade(t, 0.3, 0.001, 0.018) + 0.35 * fade(t, 0.3, 0.05, 0.03)),
  );
  const rumble = make(
    time,
    (t) => low() * fade(t, time, 0.02, time * 0.22) * (0.7 + 0.3 * Math.sin(t * 31 + seed)),
  );
  return layers(
    time,
    [band(crack, (t) => 5200 - 9000 * t, 1.4), 0, 1.5],
    [band(rumble, (t) => 90 + 420 * Math.exp(-t * 7), 1.1), 0.01, 2.2],
    [thump(150, 34, time * 0.8, 0.12), 0.01, 0.8],
  );
};

/** An explosion. size 1 = small, 2 = the end of an ultimate. */
export const boom = (size, seed) => {
  const time = 0.7 * size + 0.3;
  const noise = noiseSource(seed);
  const fire = make(time, (t) => noise() * fade(t, time, 0.003, 0.09 * size));
  return layers(
    time,
    [thump(210, 30, time, 0.13 * size), 0, 1.3],
    [band(fire, (t) => 180 + 2600 * Math.exp((-t * 7) / size), 1), 0, 1.6],
  );
};

/** Strength that gathers: a tone that climbs, and air that is pulled in. */
export const charge = (time, from, to, seed) =>
  layers(
    time,
    [
      tone(
        time,
        (t) => from + (to - from) * (t / time) ** 2,
        [
          [1, 0.5],
          [2, 0.28],
          [3.01, 0.16],
        ],
        (t) => (t / time) ** 1.6 * Math.min(1, (time - t) / 0.03),
      ),
      0,
      0.55,
    ],
    [whoosh(time, { from: 240, to: 2600, width: 0.7, peak: 0.94, seed }), 0, 0.6],
  );

/** Something that falls or flies past: a whistle that sinks. */
export const whistle = (time, from, to) =>
  tone(
    time,
    (t) => from + (to - from) * (t / time),
    [
      [1, 0.5],
      [2.01, 0.12],
    ],
    (t) => Math.sin((Math.PI * t) / time) ** 0.7,
  );

/** Glass or ice that breaks. */
export const glass = (time, seed) => {
  const random = noiseSource(seed);
  const out = silence(time);
  for (let n = 0; n < 16; n++) {
    const start = (n / 16) ** 1.7 * time * 0.6;
    const high = 2300 + Math.abs(random()) * 5200;
    const bit = tone(
      0.22,
      () => high,
      [
        [1, 0.5],
        [2.7, 0.2],
      ],
      (t) => fade(t, 0.22, 0.001, 0.028),
    );
    mix(out, bit, start, 0.4 * (1 - n / 22));
  }
  return layers(time, [out, 0, 1], [crackle(0.12, 0.02, 5200, seed + 1), 0, 1.2]);
};
