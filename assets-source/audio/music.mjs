// The harbor of Sunhaven Port. The melody is original. Notes are MIDI numbers, lengths are beats,
// 0 is a rest.
import {
  band,
  fade,
  make,
  mix,
  noiseSource,
  pitch,
  pluck,
  RATE,
  room,
  seconds,
  silence,
  tone,
} from './synth.mjs';

/** 90 beats per minute, 12 bars of 4 beats: exactly 32 seconds. */
const BEAT = 60 / 90;
const LONG = 32;

const C = [48, 60, 64, 67];
const G = [43, 59, 62, 67];
const Am = [45, 60, 64, 69];
const F = [41, 60, 65, 69];
const Em = [40, 59, 64, 67];
const Dm = [38, 62, 65, 69];
const CHORDS = [C, G, Am, F, C, Em, F, G, Am, F, Dm, G];
const MELODY = [
  [
    [76, 1],
    [79, 0.5],
    [76, 0.5],
    [74, 1],
    [72, 1],
  ],
  [
    [74, 1.5],
    [71, 0.5],
    [67, 2],
  ],
  [
    [72, 0.5],
    [76, 0.5],
    [81, 1],
    [79, 1],
    [76, 1],
  ],
  [
    [77, 1.5],
    [76, 0.5],
    [72, 2],
  ],
  [
    [79, 1],
    [84, 1],
    [83, 0.5],
    [79, 0.5],
    [76, 1],
  ],
  [
    [79, 1.5],
    [76, 0.5],
    [71, 2],
  ],
  [
    [69, 0.5],
    [72, 0.5],
    [77, 1],
    [76, 0.5],
    [74, 0.5],
    [72, 1],
  ],
  [
    [74, 3],
    [0, 1],
  ],
  [
    [81, 1],
    [79, 0.5],
    [76, 0.5],
    [72, 1],
    [76, 1],
  ],
  [
    [77, 1],
    [81, 1],
    [79, 0.5],
    [77, 0.5],
    [76, 1],
  ],
  [
    [74, 0.5],
    [77, 0.5],
    [81, 1],
    [77, 1],
    [74, 1],
  ],
  [
    [79, 1.5],
    [77, 0.5],
    [74, 1],
    [71, 1],
  ],
];

/** A breathy whistle for the melody. */
const whistle = (midi, time) =>
  tone(
    time + 0.12,
    (t) => pitch(midi) * (1 + 0.004 * Math.sin(t * 33) * Math.min(1, t * 3)),
    [
      [1, 1],
      [2, 0.22],
      [3, 0.06],
    ],
    (t) => Math.min(1, t / 0.05) * Math.min(1, (time + 0.12 - t) / 0.12) * 0.5,
  );

export function harborTheme() {
  const left = silence(LONG);
  const right = silence(LONG);
  const both = (sound, at, gain, pan = 0) => {
    mix(left, sound, at, gain * (1 - pan * 0.5), true);
    mix(right, sound, at, gain * (1 + pan * 0.5), true);
  };
  CHORDS.forEach(([bass, ...notes], bar) => {
    const start = bar * 4 * BEAT;
    both(pluck(bass, 2.2, { bright: 0.3 }), start, 0.5);
    both(pluck(bass + 7, 1.4, { bright: 0.3 }), start + 2 * BEAT, 0.3);
    // A small guitar rocks like a boat
    [0, 1, 2, 1, 2, 1, 0, 1].forEach((n, i) =>
      both(
        pluck(notes[n], 1.2, { bright: 0.55, seed: 3 + i }),
        start + i * 0.5 * BEAT,
        i % 2 ? 0.2 : 0.27,
        -0.6,
      ),
    );
    let at = start;
    for (const [midi, beats] of MELODY[bar]) {
      if (midi) {
        both(whistle(midi, beats * BEAT * 0.92), at, 0.26, 0.25);
        both(pluck(midi + 12, 1, { bright: 0.7, seed: 31 }), at, 0.1, 0.5);
      }
      at += beats * BEAT;
    }
  });
  return [left, right].map((channel) => room(channel, { size: 1.3, amount: 0.22, loop: true }));
}

/** Waves that come and go, and gulls far away. 16 seconds. */
export function harborWaves() {
  const time = 16;
  return [1, 2].map((seed) => {
    const noise = noiseSource(seed * 7);
    const TAU = Math.PI * 2;
    const raw = make(time, () => noise());
    const swell = (t) => 0.35 + 0.4 * Math.max(0, Math.sin((t / time) * TAU * 3 + seed * 0.4)) ** 2;
    const wash = band(raw, (t) => 420 + 700 * swell(t), 0.7);
    const out = wash.map((value, i) => value * swell(i / RATE));
    // The end melts into the start
    const seam = seconds(0.4);
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      out[out.length - seam + i] = out[out.length - seam + i] * (1 - t) + out[i] * t;
    }
    for (const [at, high] of [
      [3.2, 1500],
      [3.7, 1380],
      [11.4, 1620],
    ]) {
      const cry = tone(
        0.34,
        (t) => high * (1 + 0.22 * Math.sin((t / 0.34) * Math.PI)),
        [
          [1, 1],
          [2, 0.3],
        ],
        (t) => fade(t, 0.34, 0.05, 0.12),
      );
      mix(out, cry, at + seed * 0.012, 0.035, true);
    }
    return out;
  });
}

/** Wind in the grass, and small birds that answer each other. 16 seconds. */
export function meadowWind() {
  const time = 16;
  return [1, 2].map((seed) => {
    const noise = noiseSource(seed * 13);
    const TAU = Math.PI * 2;
    const raw = make(time, () => noise());
    const gust = (t) => 0.3 + 0.4 * Math.max(0, Math.sin((t / time) * TAU * 2 + seed * 0.7)) ** 2;
    const wind = band(raw, (t) => 700 + 900 * gust(t), 0.6);
    const out = wind.map((value, i) => value * gust(i / RATE) * 0.7);
    const seam = seconds(0.4);
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      out[out.length - seam + i] = out[out.length - seam + i] * (1 - t) + out[i] * t;
    }
    const birds = [
      ...[1.4, 1.62, 1.84, 9.1, 9.32].map((at) => [at, 3100, 0.09, 0.03]),
      ...[4.8, 5.15, 12.4, 12.7, 13].map((at) => [at, 2350, 0.16, 0.024]),
    ];
    for (const [at, high, long, loud] of birds) {
      const chirp = tone(
        long,
        (t) => high * (1.16 - 0.4 * Math.abs(t / long - 0.4)),
        [[1, 1]],
        (t) => fade(t, long, 0.012, 0.05),
      );
      // One kind of bird sits on the left, the other on the right
      mix(out, chirp, at, high > 3000 === (seed === 1) ? loud : loud * 0.4, true);
    }
    return out;
  });
}

/** Half a second of the loop before its start and after its end: browsers cut MP3 files differently. */
export function extend(channels) {
  const edge = seconds(0.5);
  return channels.map((channel) => {
    const out = new Float32Array(channel.length + edge * 2);
    out.set(channel.subarray(channel.length - edge), 0);
    out.set(channel, edge);
    out.set(channel.subarray(0, edge), edge + channel.length);
    return out;
  });
}
