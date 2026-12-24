// The melodies are original. Notes are MIDI numbers, lengths are beats, 0 is a rest.
import {
  RATE,
  band,
  fade,
  level,
  lowPass,
  make,
  mix,
  noiseSource,
  pitch,
  pluck,
  room,
  silence,
  tone,
  whoosh,
} from './synth.mjs';

const D = [38, 62, 66, 69];
const A = [37, 61, 64, 69];
const Bm = [35, 62, 66, 71];
const G = [31, 59, 62, 67];
const DF = [30, 62, 66, 69];
const Asus = [33, 62, 64, 69];
const A7 = [33, 61, 64, 67];
const Em = [40, 59, 64, 67];
const Fm = [42, 61, 66, 69];
const AFTER = [
  [78, 1],
  [81, 1],
  [83, 0.5],
  [81, 0.5],
  [78, 1],
];
const OPENING = [
  AFTER,
  [
    [76, 1.5],
    [78, 0.5],
    [76, 1],
    [73, 1],
  ],
  [
    [74, 1],
    [78, 1],
    [81, 0.5],
    [78, 0.5],
    [74, 1],
  ],
  [
    [71, 2],
    [74, 1],
    [76, 1],
  ],
  [
    [78, 1],
    [81, 1],
    [86, 1],
    [85, 0.5],
    [83, 0.5],
  ],
  [
    [83, 1.5],
    [81, 0.5],
    [79, 1],
    [78, 1],
  ],
];
const melodyA = [
  ...OPENING,
  [
    [76, 1],
    [74, 0.5],
    [76, 0.5],
    [78, 1],
    [81, 1],
  ],
  [
    [76, 3],
    [0, 1],
  ],
];
const melodyHome = [
  ...OPENING,
  [
    [76, 0.5],
    [78, 0.5],
    [79, 0.5],
    [78, 0.5],
    [76, 1],
    [73, 1],
  ],
  [
    [74, 3],
    [0, 1],
  ],
];
const melodyB = [
  [
    [76, 0.5],
    [79, 0.5],
    [83, 1],
    [81, 1],
    [79, 1],
  ],
  [
    [78, 2],
    [73, 1],
    [78, 1],
  ],
  [
    [79, 0.5],
    [78, 0.5],
    [79, 0.5],
    [81, 0.5],
    [83, 2],
  ],
  [
    [81, 2],
    [85, 1],
    [83, 1],
  ],
  [
    [86, 1.5],
    [85, 0.5],
    [83, 1],
    [78, 1],
  ],
  [
    [83, 1.5],
    [81, 0.5],
    [79, 1],
    [74, 1],
  ],
  [
    [76, 1],
    [79, 1],
    [78, 1],
    [76, 1],
  ],
  [
    [81, 3],
    [0, 1],
  ],
];
const chordsA = [D, A, Bm, G, DF, G, Asus, A7];
const chordsHome = [D, A, Bm, G, DF, G, A7, D];
const chordsB = [Em, Fm, G, A7, Bm, G, Em, A7];

/** A wooden flute: a soft tone, a little breath, and vibrato on long notes. */
function flute(midi, time) {
  const noise = noiseSource(midi * 97 + Math.round(time * 1000));
  const vibrato = (t) => 1 + 0.004 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t / 0.4);
  const body = tone(
    time + 0.08,
    (t) => pitch(midi) * vibrato(t) * (1 - 0.012 * Math.exp(-t * 40)),
    [
      [1, 0.8],
      [2, 0.16],
      [3, 0.09],
      [4, 0.02],
    ],
    (t) =>
      Math.min(1, t / 0.035) *
      Math.min(1, Math.max(0, time + 0.08 - t) / 0.09) *
      (0.85 + 0.15 * Math.exp(-t * 6)),
  );
  const breath = band(
    make(time, (t) => noise() * Math.exp(-t * 9)),
    () => pitch(midi) * 2,
    0.4,
  );
  return mix(body, breath, 0, 0.25);
}

/** Many slightly different voices at once, soft as strings. */
function pad(midi, time) {
  const voices = [-0.09, 0.03, 0.1].map((detune) => pitch(midi + detune));
  const raw = make(time + 0.5, (t) => {
    let sum = 0;
    for (const f of voices) sum += 2 * ((f * t) % 1) - 1;
    return (sum / 3) * Math.min(1, t / 0.45) * Math.min(1, Math.max(0, time + 0.5 - t) / 0.5);
  });
  return lowPass(lowPass(raw, 900), 1400);
}

const bass = (midi, time) =>
  tone(
    time,
    () => pitch(midi),
    [
      [1, 1],
      [2, 0.35],
      [3, 0.12],
    ],
    (t) => fade(t, time, 0.008, 0.28),
  );
const bell = (midi, time) =>
  tone(
    time,
    () => pitch(midi),
    [
      [1, 0.7],
      [2.76, 0.2],
      [5.4, 0.07],
    ],
    (t) => fade(t, time, 0.003, 0.35),
  );
const kick = () =>
  tone(
    0.22,
    (t) => 52 + 90 * Math.exp(-t * 38),
    [[1, 1]],
    (t) => fade(t, 0.22, 0.002, 0.05),
  );
const shaker = (seed) => {
  const noise = noiseSource(seed);
  return band(
    make(0.07, (t) => noise() * fade(t, 0.07, 0.012, 0.014)),
    () => 6200,
    0.7,
  );
};
const block = () =>
  tone(
    0.08,
    () => 910,
    [
      [1, 0.7],
      [1.52, 0.4],
    ],
    (t) => fade(t, 0.08, 0.001, 0.012),
  );

/** Left and right, both as long as the loop. pan -1 = left, 1 = right. */
function stage(length) {
  const left = silence(length);
  const right = silence(length);
  const add = (sound, at, gain, pan = 0) => {
    mix(left, sound, at, gain * Math.cos(((pan + 1) * Math.PI) / 4), true);
    mix(right, sound, at, gain * Math.sin(((pan + 1) * Math.PI) / 4), true);
  };
  const finish = (peak) =>
    level(
      [
        room(left, { size: 1.2, amount: 0.32, loop: true }),
        room(right, { size: 1.27, amount: 0.32, loop: true }),
      ],
      peak,
    );
  return { add, finish };
}

function sing(add, melody, startBar, beat, voice, gain, pan, shift = () => 0) {
  melody.forEach((bar, index) => {
    let at = (startBar + index) * 4 * beat;
    for (const [midi, beats] of bar) {
      if (midi) add(voice(midi + shift(midi), beats * beat * 0.96), at, gain, pan);
      at += beats * beat;
    }
  });
}

/** A third lower inside D major, for the second voice. */
const SCALE = [0, 2, 4, 5, 7, 9, 11].map((step) => (step + 2) % 12);
const thirdBelow = (midi) => {
  for (const steps of [3, 4]) if (SCALE.includes((midi - steps) % 12)) return -steps;
  return -3;
};

/** Sunleaf Meadow: 32 bars, 120 beats per minute, a bright walk. */
export function fieldTheme() {
  const beat = 0.5;
  const { add, finish } = stage(64);
  const parts = [
    { melody: melodyA, chords: chordsA },
    { melody: melodyHome, chords: chordsHome },
    { melody: melodyB, chords: chordsB },
    { melody: melodyHome, chords: chordsHome },
  ];
  parts.forEach(({ melody, chords }, part) => {
    const first = part * 8;
    sing(add, melody, first, beat, flute, part === 2 ? 0.3 : 0.34, 0.1);
    if (part === 3) sing(add, melody, first, beat, flute, 0.15, -0.45, thirdBelow);
    if (part === 2) sing(add, melody, first, beat, bell, 0.1, 0.4, () => 12);
    chords.forEach(([low, ...notes], bar) => {
      const start = (first + bar) * 4 * beat;
      for (const [n, midi] of notes.entries()) add(pad(midi, 4 * beat), start, 0.075, n - 1);
      const walk = [low, 0, 0, low + 12, low + 7, 0, low, 0];
      const arpeggio = [0, 1, 2, 1, 0 + 3, 2, 1, 2];
      for (let eighth = 0; eighth < 8; eighth++) {
        const at = start + (eighth * beat) / 2;
        const step = arpeggio[eighth];
        const midi = notes[step % 3] + (step > 2 ? 12 : 0);
        add(pluck(midi + (part === 2 ? 12 : 0), 0.9), at, 0.2, -0.35 + eighth * 0.03);
        if (walk[eighth]) add(bass(walk[eighth] + (low < 34 ? 12 : 0), 0.55), at, 0.3);
        if (part > 0) add(shaker(eighth + 1), at, eighth % 2 ? 0.2 : 0.1, 0.5);
        if (part > 0 && eighth % 4 === 0) add(kick(), at, 0.32);
        if (part > 1 && eighth % 4 === 2) add(block(), at, 0.1, -0.5);
      }
    });
  });
  return finish(0.85);
}

/** Title: the same opening, slow, with harp and bells. */
export function titleTheme() {
  const beat = 0.75;
  const { add, finish } = stage(24);
  sing(add, melodyHome, 0, beat, bell, 0.3, 0.15);
  sing(add, melodyHome, 0, beat, flute, 0.12, -0.2, () => -12);
  chordsHome.forEach(([low, ...notes], bar) => {
    const start = bar * 4 * beat;
    for (const [n, midi] of notes.entries()) add(pad(midi, 4 * beat), start, 0.12, n - 1);
    add(bass(low + (low < 34 ? 12 : 0), 2.4), start, 0.26);
    [0, 1, 2, 3, 2, 1].forEach((step, n) => {
      const midi = step === 3 ? notes[0] + 12 : notes[step];
      add(pluck(midi, 1.6), start + (n * 4 * beat) / 6, 0.22, -0.4 + n * 0.15);
    });
  });
  return finish(0.8);
}

/** Wind in the trees and birds far away. */
export function meadowAmbience() {
  const length = 24;
  const out = silence(length);
  const random = noiseSource(5);
  for (let gust = 0; gust < 9; gust++) {
    const time = 5 + random() * 1.5;
    const from = 260 + random() * 90;
    mix(
      out,
      whoosh(time, { from, to: from * 1.5, width: 0.9, peak: 0.5, seed: gust + 3 }),
      (gust * length) / 9,
      0.2,
      true,
    );
  }
  const chirp = (high, count, seed) => {
    const wobble = noiseSource(seed);
    const song = silence(count * 0.13 + 0.2);
    for (let n = 0; n < count; n++) {
      const top = high * (1 + 0.12 * wobble());
      mix(
        song,
        tone(
          0.09,
          (t) => top * (1 + 0.35 * Math.sin(Math.PI * (t / 0.09))),
          [
            [1, 1],
            [2, 0.1],
          ],
          (t) => Math.sin(Math.PI * Math.min(1, t / 0.09)) ** 2,
        ),
        n * 0.13,
        0.5 + 0.2 * wobble(),
      );
    }
    return room(song, { size: 1.6, amount: 0.9 });
  };
  for (const [at, high, count, gain] of [
    [1.4, 2900, 4, 0.09],
    [4.9, 3700, 6, 0.05],
    [8.2, 2500, 3, 0.08],
    [12.6, 3300, 5, 0.07],
    [16.1, 2900, 4, 0.05],
    [19.3, 4100, 7, 0.04],
    [22, 2600, 3, 0.07],
  ]) {
    mix(out, chirp(high, count, Math.round(at * 10)), at, gain, true);
  }
  return level([out], 0.6);
}

/** Browsers cut a different piece from the start of an MP3. So the loop goes on outside its ends. */
export function extend(channels, before = 0.5, after = 0.5) {
  return channels.map((channel) => {
    const lead = Math.round(before * RATE);
    const out = new Float32Array(channel.length + lead + Math.round(after * RATE));
    for (let i = 0; i < out.length; i++) {
      out[i] = channel[(i - lead + channel.length) % channel.length];
    }
    return out;
  });
}
