// Short sounds for actions. Every function returns one channel.
import {
  boom,
  charge,
  chime,
  crackle,
  glass,
  layers,
  metal,
  slash,
  thump,
  thunder,
  whistle,
} from './parts.mjs';
import { band, fade, make, noiseSource, room, tone, whoosh } from './synth.mjs';

/** Follows the timing of the skill: 300 ms of gathering, then the strike. */
function crescentStrike() {
  const gather = tone(
    0.32,
    (t) => 260 + 1100 * (t / 0.32) ** 2,
    [
      [1, 0.5],
      [2, 0.3],
      [3.01, 0.2],
    ],
    (t) => (t / 0.32) ** 2 * Math.min(1, (0.32 - t) / 0.03),
  );
  const noise = noiseSource(21);
  const blast = make(0.9, (t) => noise() * fade(t, 0.9, 0.004, 0.1));
  const dry = layers(
    1.7,
    [gather, 0, 0.35],
    [chime([76, 81, 85], 0.07, 0.5, 0.12), 0.02, 0.35],
    [whoosh(0.24, { from: 700, to: 3400, seed: 11 }), 0.26, 1],
    [thump(200, 44, 0.7, 0.13), 0.31, 1],
    [band(blast, (t) => 400 + 3000 * Math.exp(-t * 7), 0.9), 0.31, 0.9],
    [metal(1240, 0.8, 0.14), 0.3, 0.25],
    [chime([88, 93, 97, 100], 0.05, 0.9, 0.2), 0.36, 0.32],
  );
  return room(dry, { size: 1.4, amount: 0.32 });
}

/** A Puddle Puff bursts into drops. */
function splash() {
  const noise = noiseSource(8);
  const wet = band(
    make(0.4, (t) => noise() * fade(t, 0.4, 0.004, 0.06)),
    (t) => 2600 - 4200 * t,
    0.6,
  );
  const drop = (from, to) =>
    tone(
      0.09,
      (t) => from + (to - from) * (t / 0.09),
      [[1, 1]],
      (t) => fade(t, 0.09, 0.004, 0.03),
    );
  return layers(
    0.5,
    [wet, 0, 1],
    [drop(500, 1100), 0.02, 0.6],
    [drop(700, 1500), 0.09, 0.5],
    [drop(620, 1300), 0.16, 0.35],
  );
}

/** A drop: a tone that jumps up when the water closes over it. */
const drip = (from, to) =>
  tone(
    0.1,
    (t) => from + (to - from) * (t / 0.1) ** 1.6,
    [[1, 1]],
    (t) => fade(t, 0.1, 0.004, 0.035),
  );
/** Water that is thrown and falls. */
const wash = (time, seed) => {
  const noise = noiseSource(seed);
  return band(
    make(time, (t) => noise() * fade(t, time, 0.012, time * 0.26)),
    (t) => 420 + 2300 * Math.exp((-t / time) * 3),
    0.5,
  );
};
/** A deep, rough voice: a row of small beats. */
const croak = (high, time) =>
  tone(
    time,
    (t) => high * (1 + 0.24 * (t / time)),
    [
      [1, 0.5],
      [2, 0.4],
      [3, 0.3],
      [4, 0.2],
      [5, 0.14],
    ],
    (t) => fade(t, time, 0.012, time * 0.5) * (0.4 + 0.6 * Math.sin(t * 160) ** 2),
  );
/** A long voice under water that slides from one height to another. */
const song = (from, to, time) =>
  tone(
    time,
    (t) => {
      const share = t / time;
      return from + (to - from) * share * share * (3 - 2 * share) + 5 * Math.sin(t * 28);
    },
    [
      [1, 0.7],
      [2, 0.2],
      [3, 0.07],
    ],
    (t) => Math.sin(Math.PI * Math.min(1, t / time)) ** 0.7,
  );
const pipe = (height, time) =>
  tone(
    time,
    height,
    [
      [1, 0.9],
      [2, 0.06],
    ],
    (t) => Math.min(1, t / 0.012, (time - t) / 0.03),
  );
const yip = (high, time) =>
  tone(
    time,
    (t) => high * (1 + 0.7 * Math.sin((Math.PI * t) / time)),
    [
      [1, 0.5],
      [2, 0.34],
      [3, 0.16],
    ],
    (t) => fade(t, time, 0.008, time * 0.4),
  );
/** A bird of prey, high up. */
const cry = (high, time) =>
  tone(
    time,
    (t) => high - 900 * (t / time) ** 1.5 + 60 * Math.sin(t * 190),
    [
      [1, 0.6],
      [2, 0.2],
    ],
    (t) => Math.min(1, t / 0.03, (time - t) / 0.12),
  );
const hum = (time) =>
  tone(
    time,
    (t) => 208 + 16 * Math.sin(t * 9) + 7 * Math.sin(t * 31),
    [
      [1, 0.4],
      [2, 0.34],
      [3, 0.22],
      [4, 0.14],
      [5, 0.1],
    ],
    (t) => Math.sin(Math.PI * Math.min(1, t / time)),
  );
const growl = (high, time, seed) => {
  const noise = noiseSource(seed);
  const breath = band(
    make(time, (t) => noise() * Math.sin(Math.PI * Math.min(1, t / time)) ** 0.6),
    () => 620,
    0.7,
  );
  const voice = tone(
    time,
    (t) => high * (1.25 - 0.5 * (t / time)) + 9 * Math.sin(t * 130),
    [
      [1, 0.5],
      [2, 0.42],
      [3, 0.34],
      [4, 0.22],
      [6, 0.14],
    ],
    (t) => Math.min(1, t / 0.05) * (1 - t / time) ** 0.7 * (0.6 + 0.4 * Math.sin(t * 210)),
  );
  return layers(time, [voice, 0, 0.9], [breath, 0, 0.8]);
};

export const effects = {
  'slash-1': () => slash(900, 2600, 0.19, 1900, 1),
  'slash-2': () => slash(1100, 3000, 0.18, 2150, 2),
  'slash-3': () => slash(600, 2300, 0.27, 1600, 3),
  'crescent-strike': crescentStrike,
  /** 240 ms of gathering, then shields of light ring like glass. */
  bulwark: () =>
    room(
      layers(
        1.3,
        [whoosh(0.24, { from: 400, to: 1500, seed: 31 }), 0, 0.6],
        [thump(170, 58, 0.5, 0.12), 0.23, 1],
        [metal(880, 0.9, 0.22), 0.23, 0.3],
        [chime([69, 76, 81, 88], 0.045, 0.7, 0.2), 0.25, 0.5],
      ),
      { size: 1.2, amount: 0.3 },
    ),
  /** 160 ms of drawing back, then wood and iron meet something soft. */
  'shield-bash': () =>
    layers(
      0.8,
      [whoosh(0.18, { from: 500, to: 1700, seed: 41 }), 0, 0.7],
      [thump(240, 52, 0.5, 0.1), 0.15, 1.2],
      [crackle(0.16, 0.03, 900, 42), 0.15, 1],
      [metal(620, 0.6, 0.12), 0.16, 0.5],
    ),
  /** 280 ms until the blade is up. Then a horn call of light. */
  'dawn-rally': () =>
    room(
      layers(
        1.9,
        [whoosh(0.3, { from: 500, to: 2600, seed: 43 }), 0, 0.5],
        [chime([62, 69, 74], 0.02, 1, 0.3), 0.27, 0.7],
        [chime([78, 81, 86, 90], 0.08, 1, 0.26), 0.34, 0.5],
        [thump(140, 60, 0.5, 0.14), 0.27, 0.8],
      ),
      { size: 1.4, amount: 0.36 },
    ),
  /** 460 ms of light that gathers and a jump, then the ground answers. */
  'lumen-nova': () =>
    room(
      layers(
        2.2,
        [charge(0.46, 220, 1500, 44), 0, 0.5],
        [whoosh(0.2, { from: 2600, to: 500, seed: 45 }), 0.3, 0.8],
        [boom(0.8, 46), 0.45, 1.1],
        [thump(180, 36, 0.9, 0.2), 0.45, 1.2],
        [chime([81, 86, 90, 93, 98], 0.05, 1.1, 0.24), 0.5, 0.4],
      ),
      { size: 1.6, amount: 0.34 },
    ),
  // Acolyte
  glimmer: () =>
    layers(
      0.45,
      [chime([88, 95], 0.03, 0.3, 0.07), 0.08, 0.5],
      [whoosh(0.18, { from: 900, to: 2600, seed: 61 }), 0.1, 0.4],
    ),
  'lumen-bolt': () =>
    room(
      layers(
        1.3,
        [charge(0.28, 300, 1300, 62), 0, 0.4],
        [whoosh(0.3, { from: 600, to: 3000, seed: 63 }), 0.24, 0.8],
        [chime([81, 85, 88, 93], 0.05, 0.7, 0.18), 0.28, 0.5],
      ),
      { amount: 0.3 },
    ),
  'mending-bloom': () =>
    room(chime([69, 73, 76, 81, 85, 88], 0.09, 1.3, 0.34), { size: 1.5, amount: 0.42 }),
  'thorn-garden': () =>
    layers(
      1.5,
      [crackle(0.4, 0.14, 700, 64), 0.42, 1],
      [thump(150, 60, 0.4, 0.12), 0.44, 0.9],
      [crackle(0.3, 0.1, 1100, 65), 0.86, 0.7],
      [chime([64, 71, 76], 0.06, 0.6, 0.16), 0.46, 0.35],
    ),
  'sanctuary-pulse': () =>
    room(
      layers(
        2.4,
        [chime([57, 64, 69], 0.02, 1.9, 0.6), 0.28, 0.7],
        [chime([81, 85, 88], 0.12, 1.4, 0.3), 0.36, 0.4],
        [whoosh(0.5, { from: 300, to: 1500, seed: 66 }), 0.1, 0.5],
      ),
      { size: 1.6, amount: 0.42 },
    ),
  /** 460 ms of gathering and 380 ms until the light is down. */
  dawnfall: () =>
    room(
      layers(
        2.6,
        [charge(0.8, 260, 1700, 67), 0, 0.4],
        [boom(0.9, 68), 0.83, 1],
        [chime([74, 78, 81, 86, 90, 93], 0.05, 1.3, 0.34), 0.84, 0.6],
        [thump(170, 40, 0.8, 0.2), 0.83, 1],
      ),
      { size: 1.6, amount: 0.38 },
    ),
  // Swiftblade: thin blades and wind
  'skimming-cut': () =>
    layers(
      0.8,
      [whoosh(0.4, { from: 900, to: 5200, seed: 121, peak: 0.4 }), 0.1, 1.1],
      [metal(2100, 0.5, 0.1), 0.17, 0.3],
      [slash(1300, 3400, 0.2, 2600, 122), 0.28, 0.6],
    ),
  'three-swallows': () =>
    layers(
      0.9,
      ...[0, 1, 2].flatMap((n) => [
        [slash(900 + n * 260, 3000 + n * 300, 0.2, 2000 + n * 300, 123 + n), 0.11 + n * 0.15, 0.9],
        [metal(1700 + n * 320, 0.3, 0.06), 0.14 + n * 0.15, 0.18],
      ]),
    ),
  crosswind: () =>
    layers(
      1,
      [slash(800, 3600, 0.24, 2100, 127), 0.18, 1],
      [whoosh(0.6, { from: 2400, to: 700, seed: 128, peak: 0.15 }), 0.22, 0.9],
    ),
  'still-water': () =>
    room(
      layers(
        2,
        [whoosh(0.4, { from: 300, to: 900, seed: 129 }), 0, 0.4],
        [chime([69, 76, 83, 88], 0.14, 1.6, 0.4), 0.24, 0.7],
      ),
      { size: 1.6, amount: 0.46 },
    ),
  'hundred-wings': () =>
    room(
      layers(
        1.9,
        [charge(0.32, 400, 2200, 130), 0, 0.4],
        ...Array.from({ length: 9 }, (_, n) => [
          slash(900 + ((n * 370) % 900), 3400, 0.17, 1900 + ((n * 530) % 1100), 131 + n),
          0.3 + n * 0.095,
          0.7,
        ]),
        [metal(2400, 0.9, 0.2), 1.08, 0.35],
      ),
      { amount: 0.26 },
    ),
  // Banneret: a lot of iron, and the ground
  'great-swing': () =>
    layers(
      0.6,
      [whoosh(0.34, { from: 260, to: 1500, seed: 141, peak: 0.6 }), 0.06, 1.3],
      [thump(120, 56, 0.24, 0.06), 0.22, 0.6],
    ),
  'oath-cleave': () =>
    layers(
      1.3,
      [whoosh(0.3, { from: 300, to: 1700, seed: 142 }), 0.12, 0.9],
      [thump(170, 38, 0.7, 0.16), 0.37, 1.3],
      [crackle(0.6, 0.2, 500, 143), 0.4, 1.1],
      [metal(520, 0.6, 0.12), 0.37, 0.4],
    ),
  millwheel: () =>
    layers(
      1.4,
      ...[0, 1, 2, 3, 4].map((n) => [
        whoosh(0.26, { from: 340, to: 1500 + n * 90, seed: 144 + n, peak: 0.5 }),
        0.18 + n * 0.165,
        1.1,
      ]),
      [metal(700, 1, 0.3), 0.26, 0.16],
    ),
  /** 460 ms until the feet are down. */
  'falling-gate': () =>
    layers(
      1.5,
      [whoosh(0.34, { from: 500, to: 2400, seed: 151 }), 0.1, 0.7],
      [boom(0.7, 152), 0.45, 1.1],
      [thump(190, 40, 0.7, 0.16), 0.45, 1.3],
      [crackle(0.4, 0.12, 600, 153), 0.48, 0.8],
      [metal(480, 0.9, 0.2), 0.46, 0.35],
    ),
  unbowed: () =>
    room(
      layers(
        1.8,
        [thump(130, 62, 0.4, 0.1), 0.25, 1],
        [chime([50, 57, 62, 69], 0.03, 1.4, 0.4), 0.26, 0.8],
        [metal(660, 0.9, 0.24), 0.26, 0.3],
      ),
      { size: 1.3, amount: 0.34 },
    ),
  /** 620 ms of lifting, then a tower of light comes down. */
  'last-verdict': () =>
    room(
      layers(
        2.8,
        [charge(0.62, 160, 1200, 154), 0, 0.5],
        [chime([62, 69, 74, 81], 0.1, 0.8, 0.3), 0.1, 0.35],
        [boom(1.1, 155), 0.7, 1.3],
        [thump(150, 32, 1, 0.24), 0.7, 1.3],
        [metal(420, 1.4, 0.34), 0.7, 0.4],
        [chime([74, 81, 86, 93], 0.05, 1.3, 0.34), 0.76, 0.45],
      ),
      { size: 1.7, amount: 0.38 },
    ),
  // Twinfang: quick and hot
  'fang-flurry': () =>
    layers(
      0.9,
      ...Array.from({ length: 6 }, (_, n) => [
        slash(1000 + (n % 2) * 420, 2900, 0.13, 1700 + (n % 2) * 600, 161 + n),
        0.1 + n * 0.082,
        0.8,
      ]),
    ),
  'cross-rend': () =>
    layers(
      1,
      [slash(700, 3000, 0.24, 1700, 168), 0.17, 1],
      [slash(1100, 3600, 0.24, 2300, 169), 0.2, 1],
      [thump(210, 70, 0.3, 0.07), 0.2, 0.9],
      [crackle(0.4, 0.12, 1500, 170), 0.22, 0.6],
    ),
  'whirling-fangs': () =>
    layers(
      1,
      ...Array.from({ length: 6 }, (_, n) => [
        whoosh(0.13, { from: 1500, to: 3400, seed: 171 + n, peak: 0.4 }),
        0.17 + n * 0.09,
        0.9 - n * 0.12,
      ]),
      [metal(1500, 0.6, 0.14), 0.18, 0.25],
    ),
  'wild-tempo': () =>
    layers(
      1.3,
      ...[0, 1, 2, 3].map((n) => [thump(150 + n * 24, 60, 0.2, 0.05), 0.02 + 0.2 * n ** 0.8, 1]),
      [whoosh(0.7, { from: 300, to: 2600, seed: 178 }), 0.16, 0.7],
      [crackle(0.6, 0.2, 1300, 179), 0.24, 0.6],
    ),
  'dance-of-embers': () =>
    layers(
      1.9,
      [charge(0.28, 240, 1300, 181), 0, 0.4],
      ...Array.from({ length: 12 }, (_, n) => [
        slash(800 + ((n * 290) % 700), 2700, 0.14, 1500 + ((n * 410) % 900), 182 + n),
        0.26 + n * 0.08,
        0.62,
      ]),
      [crackle(1, 0.5, 1200, 195), 0.3, 0.6],
      [boom(0.5, 196), 1.16, 0.7],
    ),
  // Stillfist: air, wood and one bell
  palm: () =>
    layers(
      0.5,
      ...[0, 1, 2].flatMap((n) => [
        [
          whoosh(0.1, { from: 900 + n * 200, to: 2600, seed: 221 + n, peak: 0.5 }),
          0.05 + n * 0.115,
          0.8,
        ],
        [thump(230 - n * 26, 90, 0.12, 0.03), 0.09 + n * 0.115, 0.6],
      ]),
    ),
  stonebreaker: () =>
    layers(
      1.2,
      [whoosh(0.28, { from: 240, to: 1100, seed: 225, peak: 0.8 }), 0, 0.6],
      [thump(260, 44, 0.6, 0.12), 0.28, 1.4],
      [crackle(0.5, 0.12, 700, 226), 0.29, 1.2],
      [crackle(0.4, 0.1, 1900, 227), 0.34, 0.5],
    ),
  'willow-kicks': () =>
    layers(
      1.1,
      ...Array.from({ length: 6 }, (_, n) => [
        whoosh(0.17, { from: 600 + n * 60, to: 2100 + n * 160, seed: 228 + n, peak: 0.45 }),
        0.13 + n * 0.105,
        1,
      ]),
      [thump(160, 70, 0.2, 0.05), 0.68, 0.7],
    ),
  'still-breath': () =>
    room(
      layers(
        2.2,
        [whoosh(0.9, { from: 260, to: 1200, seed: 235, peak: 0.4 }), 0, 0.7],
        [whoosh(0.9, { from: 1100, to: 240, seed: 236, peak: 0.3 }), 0.8, 0.5],
        [chime([62, 69, 74, 78], 0.16, 1.4, 0.4), 0.32, 0.6],
      ),
      { size: 1.6, amount: 0.44 },
    ),
  /** 360 ms, then a bell that is heard in the next valley. */
  'temple-bell': () =>
    room(
      layers(
        3,
        [whoosh(0.3, { from: 400, to: 1500, seed: 237 }), 0.04, 0.5],
        [metal(196, 2.6, 0.9), 0.36, 1.1],
        [metal(311, 2, 0.6), 0.36, 0.5],
        [metal(523, 1.4, 0.34), 0.36, 0.3],
        [thump(130, 40, 0.8, 0.2), 0.36, 1.1],
      ),
      { size: 1.8, amount: 0.42 },
    ),
  'thousand-palms': () =>
    room(
      layers(
        2.3,
        [charge(0.34, 200, 1300, 238), 0, 0.4],
        ...Array.from({ length: 9 }, (_, n) => [
          thump(250 + ((n * 47) % 80), 90, 0.13, 0.035),
          0.34 + n * 0.095,
          0.7,
        ]),
        ...Array.from({ length: 9 }, (_, n) => [
          whoosh(0.1, { from: 1000, to: 2500 + ((n * 310) % 700), seed: 239 + n, peak: 0.5 }),
          0.31 + n * 0.095,
          0.6,
        ]),
        [boom(0.9, 249), 1.2, 1.2],
        [thump(190, 34, 0.9, 0.2), 1.2, 1.3],
        [metal(294, 1, 0.3), 1.2, 0.3],
      ),
      { size: 1.4, amount: 0.3 },
    ),
  // Starsage: glass, and the weather
  'star-seed': () =>
    layers(
      0.55,
      [chime([81, 88], 0.05, 0.34, 0.09), 0.16, 0.5],
      [whoosh(0.24, { from: 500, to: 1700, seed: 251 }), 0.18, 0.5],
    ),
  'three-comets': () =>
    layers(
      1.2,
      [charge(0.36, 260, 1500, 252), 0, 0.45],
      ...[0, 1, 2].flatMap((n) => [
        [
          whoosh(0.5, { from: 2300 - n * 200, to: 600, seed: 253 + n, peak: 0.12 }),
          0.37 + n * 0.05,
          0.8,
        ],
        [chime([86 + n * 5], 0.01, 0.6, 0.16), 0.37 + n * 0.05, 0.4],
      ]),
    ),
  'deep-well': () =>
    room(
      layers(
        3.6,
        [whoosh(3, { from: 900, to: 120, seed: 256, peak: 0.2 }), 0.36, 1],
        [thump(90, 28, 1.6, 0.5), 0.4, 1],
        [chime([57, 53, 50, 45], 0.24, 1.6, 0.5), 0.4, 0.4],
      ),
      { size: 1.6, amount: 0.4 },
    ),
  thunderhead: () =>
    layers(
      5.4,
      [charge(0.4, 160, 900, 257), 0, 0.35],
      ...[0, 1, 2, 3].map((n) => [thunder(1.1, 258 + n), 0.8 + n * 1.12, n % 2 ? 0.6 : 0.9]),
      [whoosh(4, { from: 300, to: 700, seed: 262, peak: 0.4 }), 0.5, 0.35],
    ),
  'star-chart': () =>
    room(
      layers(
        2.1,
        [chime([69, 76, 81, 88, 93, 100], 0.07, 1.3, 0.34), 0.24, 0.7],
        [whoosh(0.6, { from: 700, to: 3200, seed: 263 }), 0.1, 0.4],
      ),
      { size: 1.6, amount: 0.46 },
    ),
  /** 620 ms, then 700 ms of night, then a star every 230 ms. */
  'nine-stars': () =>
    room(
      layers(
        4.6,
        [charge(1.2, 90, 700, 264), 0.1, 0.5],
        [chime([93, 88, 85, 81, 76], 0.13, 1, 0.3), 0.3, 0.35],
        ...Array.from({ length: 9 }, (_, n) => [
          whoosh(0.22, { from: 3000, to: 500, seed: 265 + n, peak: 0.6 }),
          1.1 + n * 0.23,
          0.5,
        ]),
        ...Array.from({ length: 9 }, (_, n) => [
          boom(n === 8 ? 1 : 0.35, 275 + n),
          1.32 + n * 0.23,
          n === 8 ? 1.3 : 0.7,
        ]),
        [thump(140, 30, 1, 0.24), 3.16, 1.2],
      ),
      { size: 1.7, amount: 0.34 },
    ),
  // Dawnkeeper: bells as small as a thimble, and a choir of light
  'wick-light': () =>
    layers(
      0.5,
      [chime([84, 91], 0.04, 0.32, 0.08), 0.12, 0.5],
      [whoosh(0.2, { from: 700, to: 2100, seed: 285 }), 0.12, 0.4],
    ),
  'halo-toss': () =>
    layers(
      1,
      [whoosh(0.5, { from: 900, to: 3000, seed: 286, peak: 0.3 }), 0.2, 0.9],
      [metal(1568, 0.8, 0.22), 0.25, 0.35],
      [chime([79, 86, 91], 0.05, 0.6, 0.18), 0.25, 0.45],
    ),
  'feather-ward': () =>
    room(
      layers(
        1.7,
        [whoosh(0.34, { from: 300, to: 1300, seed: 287, peak: 0.5 }), 0.1, 0.9],
        [whoosh(0.34, { from: 340, to: 1000, seed: 288, peak: 0.5 }), 0.36, 0.8],
        [chime([67, 74, 79, 83], 0.05, 1.1, 0.34), 0.3, 0.65],
      ),
      { size: 1.4, amount: 0.4 },
    ),
  'morning-hymn': () =>
    room(
      layers(
        2.8,
        [chime([62, 66, 69], 0.01, 1.6, 0.6), 0.32, 0.6],
        [chime([67, 71, 74], 0.01, 1.6, 0.6), 0.74, 0.6],
        [chime([69, 74, 78, 86], 0.02, 1.8, 0.7), 1.16, 0.7],
      ),
      { size: 1.8, amount: 0.5 },
    ),
  'telling-light': () =>
    room(
      layers(
        2,
        [chime([91, 86, 83, 79], 0.09, 1.1, 0.3), 0.26, 0.55],
        [whoosh(1.2, { from: 1800, to: 500, seed: 289, peak: 0.2 }), 0.3, 0.5],
      ),
      { size: 1.5, amount: 0.42 },
    ),
  /** 560 ms before the sun is up. */
  'second-morning': () =>
    room(
      layers(
        3.4,
        [charge(0.56, 200, 1400, 290), 0, 0.4],
        [boom(0.8, 291), 0.56, 0.9],
        [thump(120, 40, 0.9, 0.24), 0.56, 0.9],
        [chime([62, 69, 74, 78, 81, 86], 0.03, 2.2, 0.8), 0.56, 0.9],
        [whoosh(1, { from: 400, to: 2400, seed: 292, peak: 0.3 }), 0.5, 0.7],
        [chime([93, 98, 102], 0.12, 1.2, 0.3), 0.9, 0.3],
      ),
      { size: 1.8, amount: 0.46 },
    ),
  // Wellcaller: water, and small voices in it
  'ladle-toss': () =>
    layers(
      0.55,
      [whoosh(0.16, { from: 600, to: 1900, seed: 301 }), 0.08, 0.6],
      [drip(480, 1050), 0.17, 0.6],
      [drip(700, 1500), 0.23, 0.4],
    ),
  'slip-under': () =>
    layers(
      0.7,
      [wash(0.3, 302), 0, 0.8],
      [drip(900, 320), 0.02, 0.6],
      [wash(0.34, 303), 0.22, 0.9],
      [drip(400, 1200), 0.24, 0.6],
    ),
  /** 300 ms, then two of them jump out. */
  'call-droplings': () =>
    room(
      layers(
        1.5,
        [whoosh(0.3, { from: 300, to: 1500, seed: 304, peak: 0.8 }), 0, 0.5],
        [wash(0.5, 305), 0.29, 0.9],
        ...[0, 1, 2, 3, 4].map((n) => [drip(420 + n * 130, 980 + n * 240), 0.3 + n * 0.08, 0.6]),
        [chime([76, 81, 88], 0.09, 0.6, 0.16), 0.36, 0.45],
      ),
      { size: 1.2, amount: 0.34 },
    ),
  'call-drum-toad': () =>
    room(
      layers(
        1.6,
        [whoosh(0.34, { from: 240, to: 1000, seed: 306, peak: 0.8 }), 0, 0.5],
        [wash(0.6, 307), 0.35, 1],
        [thump(190, 62, 0.5, 0.14), 0.36, 1.3],
        [croak(118, 0.24), 0.62, 0.8],
        [croak(142, 0.2), 0.92, 0.7],
      ),
      { size: 1.2, amount: 0.3 },
    ),
  moonwell: () =>
    room(
      layers(
        3,
        [whoosh(0.4, { from: 1400, to: 360, seed: 308 }), 0.04, 0.4],
        [wash(0.7, 309), 0.32, 0.7],
        [chime([62, 69, 74, 81, 86], 0.15, 1.6, 0.5), 0.34, 0.65],
        ...[0, 1, 2, 3].map((n) => [drip(560 + n * 90, 1200), 0.9 + n * 0.42, 0.35]),
      ),
      { size: 1.8, amount: 0.48 },
    ),
  overflow: () =>
    layers(
      1.4,
      [charge(0.28, 160, 900, 310), 0, 0.4],
      [wash(0.8, 311), 0.28, 1.4],
      [thump(210, 48, 0.5, 0.12), 0.28, 1.2],
      ...[0, 1, 2, 3, 4].map((n) => [drip(380 + n * 160, 1100 + n * 200), 0.36 + n * 0.07, 0.5]),
    ),
  /** 620 ms of rising water, the sea, and then its oldest voice. */
  'call-tidewhale': () =>
    room(
      layers(
        4,
        [whoosh(0.66, { from: 120, to: 1100, seed: 312, peak: 0.9 }), 0, 0.9],
        [boom(1.1, 313), 0.6, 1.1],
        [wash(1.7, 314), 0.6, 1.5],
        [thump(150, 32, 1, 0.26), 0.6, 1.3],
        [song(196, 330, 1.5), 0.95, 0.9],
        [song(262, 175, 1.1), 2.1, 0.6],
        [chime([74, 81, 86], 0.12, 1.4, 0.4), 0.8, 0.3],
      ),
      { size: 1.9, amount: 0.44 },
    ),
  'helper-drop': () => layers(0.35, [drip(760, 1500), 0.2, 0.6]),
  /** 420 ms: a croak, the jump, and the ground. */
  'toad-stomp': () =>
    layers(
      0.95,
      [croak(130, 0.18), 0, 0.7],
      [thump(200, 50, 0.4, 0.1), 0.42, 1.3],
      [wash(0.35, 316), 0.42, 0.7],
    ),
  'whale-song': () =>
    room(
      layers(
        1.9,
        [song(247, 370, 0.8), 0, 0.8],
        [wash(0.8, 317), 0.6, 1],
        [thump(160, 44, 0.5, 0.14), 0.62, 0.9],
      ),
      { size: 1.6, amount: 0.4 },
    ),
  // Beastfriend: wood, wings and one fox
  'acorn-shot': () =>
    layers(
      0.4,
      [thump(420, 180, 0.09, 0.02), 0.14, 0.9],
      [whoosh(0.16, { from: 900, to: 2600, seed: 321 }), 0.15, 0.6],
      [thump(900, 620, 0.05, 0.01), 0.16, 0.5],
    ),
  'hare-hop': () =>
    layers(
      0.55,
      ...[0, 1, 2].flatMap((n) => [
        [thump(300 + n * 40, 130, 0.1, 0.03), n * 0.115, 0.8],
        [crackle(0.1, 0.02, 2600, 322 + n), n * 0.115, 0.4],
      ]),
      [whoosh(0.3, { from: 600, to: 1700, seed: 325 }), 0, 0.5],
    ),
  /** Two fingers between the teeth. */
  fetch: () =>
    layers(
      0.6,
      [pipe((t) => 1500 + 900 * Math.min(1, t / 0.07), 0.12), 0.02, 0.45],
      [pipe((t) => 2500 - 700 * (t / 0.2), 0.2), 0.17, 0.5],
    ),
  'fox-bite': () =>
    layers(0.45, [yip(620, 0.1), 0.04, 0.5], [crackle(0.08, 0.016, 1900, 326), 0.21, 1.1]),
  'fox-pounce': () =>
    layers(
      0.8,
      [yip(700, 0.14), 0, 0.7],
      [whoosh(0.2, { from: 500, to: 2200, seed: 327 }), 0.05, 0.7],
      [crackle(0.14, 0.03, 1500, 328), 0.25, 1.3],
      [thump(240, 60, 0.35, 0.08), 0.26, 1.2],
    ),
  'hedgehog-roll': () =>
    layers(
      1.2,
      [whoosh(0.28, { from: 300, to: 1200, seed: 329, peak: 0.8 }), 0, 0.5],
      ...Array.from({ length: 11 }, (_, n) => [
        crackle(0.08, 0.018, 700 + ((n * 270) % 900), 330 + n),
        0.26 + n * 0.066,
        0.9 - n * 0.05,
      ]),
      [thump(210, 90, 0.2, 0.06), 0.26, 0.9],
    ),
  'honey-treat': () =>
    room(
      layers(
        2.2,
        [hum(1.4), 0.1, 0.4],
        [thump(520, 200, 0.12, 0.03), 0.28, 0.6],
        [chime([66, 70, 73, 78, 82], 0.09, 1.1, 0.32), 0.3, 0.75],
      ),
      { size: 1.3, amount: 0.4 },
    ),
  /** 260 ms, then a kite every 260 ms, the first after 380. */
  'kites-above': () =>
    layers(
      2.2,
      [cry(2300, 0.42), 0.08, 0.5],
      ...[0, 1, 2, 3].flatMap((n) => [
        [whoosh(0.26, { from: 3000, to: 700, seed: 342 + n, peak: 0.6 }), 0.4 + n * 0.26, 0.9],
        [thump(230 - n * 14, 70, 0.22, 0.06), 0.64 + n * 0.26, n === 3 ? 1.2 : 0.8],
      ]),
      [cry(2700, 0.3), 0.9, 0.3],
    ),
  /** 560 ms of breath, then the whole forest. */
  'wild-heart': () =>
    room(
      layers(
        3,
        [whoosh(0.56, { from: 160, to: 900, seed: 346, peak: 0.85 }), 0, 0.8],
        [growl(108, 1.5, 347), 0.55, 1.5],
        [boom(0.9, 348), 0.56, 1],
        [thump(150, 36, 0.9, 0.2), 0.56, 1.3],
        [crackle(0.9, 0.24, 900, 349), 0.62, 0.7],
        [chime([62, 69, 74, 81], 0.06, 1.4, 0.4), 0.7, 0.35],
      ),
      { size: 1.7, amount: 0.38 },
    ),
  'elder-swipe': () =>
    layers(
      0.8,
      [growl(150, 0.26, 350), 0, 0.7],
      ...[0, 1, 2].map((n) => [
        whoosh(0.17, { from: 700, to: 3000 + n * 200, seed: 351 + n, peak: 0.4 }),
        0.22 + n * 0.03,
        0.9,
      ]),
      [thump(210, 70, 0.24, 0.06), 0.28, 0.8],
    ),
  // Duskblade: almost nothing
  smoke: () =>
    layers(
      0.5,
      [whoosh(0.34, { from: 1400, to: 300, seed: 201, peak: 0.12 }), 0, 0.9],
      [thump(130, 60, 0.12, 0.03), 0, 0.4],
    ),
  'thrown-thorns': () =>
    layers(
      0.6,
      ...[0, 1, 2].flatMap((n) => [
        [
          whoosh(0.14, { from: 2200 + n * 300, to: 5600, seed: 202 + n, peak: 0.2 }),
          0.14 + n * 0.03,
          0.7,
        ],
        [metal(2600 + n * 300, 0.14, 0.03), 0.15 + n * 0.03, 0.14],
      ]),
    ),
  'behind-you': () =>
    layers(
      0.9,
      [whoosh(0.2, { from: 1800, to: 300, seed: 206, peak: 0.1 }), 0, 0.7],
      [slash(1200, 4200, 0.16, 2900, 207), 0.19, 1],
      [metal(2900, 0.5, 0.09), 0.2, 0.26],
    ),
  'dusk-mist': () =>
    room(
      layers(
        1.9,
        [whoosh(1.2, { from: 260, to: 900, seed: 208, peak: 0.3 }), 0.12, 1],
        [chime([50, 53, 57], 0.05, 1.2, 0.4), 0.2, 0.4],
      ),
      { size: 1.5, amount: 0.42 },
    ),
  'veil-of-dusk': () =>
    room(
      layers(
        1.5,
        [whoosh(0.7, { from: 2400, to: 240, seed: 209, peak: 0.1 }), 0.05, 0.9],
        [chime([81, 77, 74, 69], 0.07, 0.9, 0.24), 0.18, 0.4],
      ),
      { size: 1.4, amount: 0.42 },
    ),
  /** 460 ms of silence that gets deeper, and one cut. */
  'last-light': () =>
    room(
      layers(
        2.4,
        [whoosh(0.46, { from: 1600, to: 160, seed: 210, peak: 0.7 }), 0, 0.7],
        [slash(1000, 5000, 0.3, 3100, 211), 0.45, 1.2],
        [metal(3100, 1.4, 0.3), 0.47, 0.35],
        [thump(150, 34, 0.9, 0.2), 0.58, 1.1],
        [chime([62, 65, 69, 74], 0.02, 1.2, 0.36), 0.6, 0.4],
      ),
      { size: 1.7, amount: 0.42 },
    ),
  // Scout
  bow: () =>
    layers(
      0.36,
      [thump(420, 190, 0.09, 0.02), 0.14, 0.9],
      [whoosh(0.16, { from: 1600, to: 4200, seed: 71, peak: 0.2 }), 0.15, 0.7],
      [metal(980, 0.12, 0.025), 0.14, 0.14],
    ),
  'piercing-shot': () =>
    room(
      layers(
        1.2,
        [charge(0.31, 240, 1100, 72), 0, 0.45],
        [thump(360, 90, 0.2, 0.05), 0.31, 1],
        [whoosh(0.42, { from: 1000, to: 5200, seed: 73, peak: 0.2 }), 0.31, 1.2],
        [whistle(0.4, 2400, 1300), 0.33, 0.25],
      ),
      { amount: 0.26 },
    ),
  'feather-fan': () =>
    layers(
      0.7,
      ...[0, 1, 2, 3, 4].flatMap((n) => [
        [thump(440 - n * 24, 190, 0.08, 0.02), 0.19 + n * 0.022, 0.6],
        [whoosh(0.2, { from: 1400 + n * 200, to: 4300, seed: 74 + n }), 0.2 + n * 0.022, 0.4],
      ]),
    ),
  'snare-trap': () =>
    layers(
      0.6,
      [crackle(0.14, 0.03, 900, 80), 0.18, 0.9],
      [metal(740, 0.24, 0.05), 0.22, 0.4],
      [thump(210, 90, 0.14, 0.04), 0.2, 0.8],
    ),
  'falcon-eye': () =>
    room(
      layers(
        1.5,
        [whistle(0.34, 2700, 1700), 0.2, 0.5],
        [whistle(0.3, 2500, 1500), 0.52, 0.32],
        [whoosh(0.5, { from: 500, to: 2600, seed: 81 }), 0.12, 0.6],
        [chime([71, 78, 83], 0.05, 0.9, 0.22), 0.24, 0.4],
      ),
      { size: 1.4, amount: 0.36 },
    ),
  'falcon-rain': () =>
    room(
      layers(
        2.6,
        [whistle(0.5, 2900, 1200), 0.36, 0.55],
        ...[0, 1, 2, 3, 4].flatMap((n) => [
          [whoosh(0.24, { from: 3800, to: 900, seed: 82 + n }), 0.72 + n * 0.24, 0.6],
          [thump(230, 70, 0.24, 0.06), 0.84 + n * 0.24, 0.8],
          [crackle(0.14, 0.03, 1500, 87 + n), 0.84 + n * 0.24, 0.8],
        ]),
      ),
      { amount: 0.28 },
    ),
  // Apprentice
  'star-dart': () =>
    layers(
      0.4,
      [chime([84, 91, 96], 0.02, 0.26, 0.06), 0.12, 0.45],
      [whoosh(0.16, { from: 1100, to: 3300, seed: 92 }), 0.14, 0.45],
    ),
  blink: () =>
    layers(
      0.5,
      [chime([76, 88], 0.09, 0.3, 0.08), 0, 0.5],
      [whoosh(0.16, { from: 3200, to: 700, seed: 93 }), 0, 0.7],
      [whoosh(0.16, { from: 700, to: 3600, seed: 94 }), 0.12, 0.7],
    ),
  'ember-orb': () =>
    layers(
      1,
      [charge(0.3, 160, 700, 95), 0, 0.5],
      [whoosh(0.5, { from: 300, to: 1500, seed: 96 }), 0.28, 1.1],
      [crackle(0.5, 0.16, 800, 97), 0.3, 0.7],
    ),
  burst: () =>
    layers(
      0.9,
      [boom(0.6, 98), 0, 1],
      [thump(200, 46, 0.5, 0.12), 0, 1],
      [crackle(0.3, 0.07, 1300, 99), 0.02, 0.9],
    ),
  'arc-lightning': () =>
    layers(1.4, [charge(0.25, 500, 2400, 100), 0, 0.35], [thunder(1.1, 101), 0.24, 1.1]),
  'frost-ring': () =>
    room(
      layers(
        1.4,
        [whoosh(0.3, { from: 2600, to: 700, seed: 102 }), 0.06, 0.6],
        [glass(0.7, 103), 0.26, 0.9],
        [chime([86, 93, 98], 0.04, 0.6, 0.14), 0.27, 0.4],
        [thump(190, 60, 0.4, 0.1), 0.26, 0.8],
      ),
      { amount: 0.32 },
    ),
  'star-veil': () => room(chime([74, 81, 86, 90, 93], 0.06, 1.1, 0.26), { size: 1.4, amount: 0.4 }),
  /** 520 ms of asking, 620 ms of falling. */
  'falling-star': () =>
    room(
      layers(
        3,
        [chime([62, 69, 74, 81], 0.1, 0.9, 0.26), 0.04, 0.5],
        [whistle(0.62, 2200, 500), 0.52, 0.5],
        [whoosh(0.6, { from: 500, to: 3200, seed: 104, peak: 0.9 }), 0.52, 0.9],
        [boom(1.2, 105), 1.13, 1.3],
        [thump(150, 32, 1, 0.26), 1.13, 1.3],
      ),
      { size: 1.7, amount: 0.34 },
    ),
  dash: () =>
    layers(
      0.4,
      [whoosh(0.26, { from: 900, to: 3600, seed: 47, peak: 0.25 }), 0, 0.9],
      [thump(300, 160, 0.08, 0.02), 0, 0.5],
    ),
  splash,
  hit: () =>
    layers(
      0.22,
      [thump(260, 90, 0.16, 0.03), 0, 0.8],
      [crackle(0.09, 0.015, 2400, 4), 0, 1.1],
      [metal(2300, 0.18, 0.03), 0, 0.12],
    ),
  'hit-heavy': () =>
    layers(
      0.42,
      [thump(230, 48, 0.36, 0.08), 0, 1.1],
      [crackle(0.18, 0.03, 1500, 5), 0, 1.3],
      [metal(1700, 0.36, 0.06), 0, 0.2],
    ),
  hurt: () =>
    layers(
      0.32,
      [thump(330, 120, 0.2, 0.05), 0, 0.9],
      [crackle(0.12, 0.02, 900, 6), 0, 1],
      [
        tone(
          0.26,
          (t) => 420 - 700 * t,
          [
            [1, 0.5],
            [2, 0.3],
            [3, 0.15],
          ],
          (t) => fade(t, 0.26, 0.004, 0.06),
        ),
        0.01,
        0.35,
      ],
    ),
  jump: () =>
    layers(
      0.2,
      [
        tone(
          0.17,
          (t) => 260 + 1500 * t,
          [
            [1, 0.6],
            [2, 0.12],
          ],
          (t) => fade(t, 0.17, 0.006, 0.05),
        ),
        0,
        0.6,
      ],
      [whoosh(0.16, { from: 500, to: 1500, seed: 7 }), 0, 0.4],
    ),
  'air-jump': () =>
    layers(
      0.5,
      [whoosh(0.26, { from: 600, to: 2800, seed: 8 }), 0, 0.7],
      [chime([81, 88], 0.05, 0.36, 0.08), 0, 0.5],
    ),
  land: () =>
    layers(0.15, [thump(150, 60, 0.13, 0.025), 0, 0.8], [crackle(0.09, 0.018, 700, 9), 0, 0.8]),
  step: () =>
    layers(0.08, [crackle(0.07, 0.011, 1000, 10), 0, 1], [thump(120, 70, 0.06, 0.012), 0, 0.5]),
  notice: () => chime([79, 86], 0.07, 0.2, 0.05),
  'enemy-attack': () =>
    layers(
      0.3,
      [
        tone(
          0.26,
          (t) => 150 + 420 * (t / 0.26) ** 2,
          [
            [1, 0.5],
            [2, 0.35],
            [3, 0.2],
          ],
          (t) => fade(t, 0.26, 0.03, 0.12),
        ),
        0,
        0.7,
      ],
      [whoosh(0.24, { from: 400, to: 1200, seed: 15, peak: 0.7 }), 0.02, 0.5],
    ),
  'enemy-defeated': () =>
    layers(
      0.6,
      [
        tone(
          0.16,
          (t) => 520 - 1900 * t,
          [
            [1, 0.6],
            [2, 0.2],
          ],
          (t) => fade(t, 0.16, 0.004, 0.06),
        ),
        0,
        0.6,
      ],
      [crackle(0.14, 0.03, 1300, 16), 0.1, 0.8],
      [chime([86, 90, 93], 0.05, 0.3, 0.07), 0.12, 0.4],
    ),
  'player-defeated': () => room(chime([74, 70, 67, 62], 0.2, 0.8, 0.22), { amount: 0.4 }),
  respawn: () => room(chime([62, 69, 74, 78, 81], 0.08, 0.8, 0.2), { amount: 0.4 }),
  /** A rising fanfare with a warm chord under it. */
  'level-up': () =>
    room(
      layers(
        2.4,
        [thump(150, 60, 0.4, 0.12), 0, 0.5],
        [chime([62, 66, 69, 74], 0.09, 0.6, 0.16), 0, 0.7],
        [chime([74, 78, 81, 86, 90], 0.07, 1.4, 0.34), 0.34, 0.8],
        [whoosh(0.5, { from: 500, to: 4200, seed: 31 }), 0.12, 0.35],
        [chime([50, 57, 62], 0, 1.8, 0.6), 0.36, 0.5],
      ),
      { size: 1.4, amount: 0.4 },
    ),
  'quest-step': () => room(chime([69, 74, 81], 0.09, 0.7, 0.18), { amount: 0.35 }),
  'quest-done': () =>
    room(
      layers(
        3,
        [chime([62, 69, 74, 78], 0.12, 0.8, 0.2), 0, 0.7],
        [chime([67, 74, 79, 83], 0.12, 0.8, 0.2), 0.52, 0.7],
        [chime([69, 74, 78, 81, 86, 93], 0.08, 1.6, 0.4), 1.04, 0.8],
        [chime([50, 57], 0, 1.8, 0.7), 1.04, 0.5],
      ),
      { size: 1.6, amount: 0.4 },
    ),
  /** A small chest opens. */
  'gear-found': () =>
    layers(
      0.7,
      [thump(190, 110, 0.12, 0.03), 0, 0.5],
      [chime([74, 81, 86], 0.06, 0.4, 0.09), 0.05, 0.7],
    ),
  /** It shines from inside. */
  'gear-great': () =>
    room(
      layers(
        1.9,
        [thump(150, 80, 0.2, 0.05), 0, 0.5],
        [whoosh(0.4, { from: 700, to: 5200, seed: 47 }), 0.05, 0.3],
        [chime([69, 74, 78, 81, 86, 90, 93], 0.055, 1, 0.26), 0.1, 0.8],
        [chime([50, 57, 66], 0, 1.5, 0.5), 0.3, 0.45],
      ),
      { size: 1.3, amount: 0.4 },
    ),
  /** Something small lands in the bag. */
  coin: () => chime([88, 95], 0.045, 0.2, 0.05),
  /** A boar that has had enough. */
  snort: () =>
    layers(
      0.5,
      [crackle(0.2, 0.06, 500, 51), 0, 1],
      [thump(130, 70, 0.3, 0.08), 0.04, 1],
      [crackle(0.18, 0.05, 700, 52), 0.2, 0.8],
    ),
  talk: () => chime([74, 78], 0.05, 0.16, 0.04),
  /** The lid of a crate, then something shiny inside. */
  drink: () =>
    layers(
      0.62,
      [thump(620, 240, 0.06, 0.012), 0, 0.8],
      [thump(300, 430, 0.09, 0.03), 0.14, 0.7],
      [thump(320, 460, 0.09, 0.03), 0.27, 0.7],
      [thump(340, 520, 0.1, 0.03), 0.4, 0.7],
      [chime([86, 93], 0.06, 0.2, 0.06), 0.42, 0.25],
    ),
  /** The captain: wood that cracks and a deep blow on the ground. */
  refused: () =>
    layers(
      0.2,
      [
        tone(
          0.08,
          () => 196,
          [
            [1, 0.6],
            [3, 0.2],
          ],
          (t) => fade(t, 0.08, 0.004, 0.04),
        ),
        0,
        0.7,
      ],
      [
        tone(
          0.1,
          () => 165,
          [
            [1, 0.6],
            [3, 0.2],
          ],
          (t) => fade(t, 0.1, 0.004, 0.04),
        ),
        0.09,
        0.7,
      ],
    ),
  click: () =>
    layers(0.07, [
      tone(
        0.06,
        () => 1250,
        [
          [1, 0.6],
          [2.4, 0.2],
        ],
        (t) => fade(t, 0.06, 0.001, 0.01),
      ),
      0,
      0.8,
    ]),
};
