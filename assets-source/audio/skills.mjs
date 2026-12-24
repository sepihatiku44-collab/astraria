// Sounds of the classes. A skill has one long sound that starts with the cast, so the times in it are
// the times of the skill in packages/content/src/skills.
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
import { fade, room, tone, whoosh } from './synth.mjs';

const blade = (high, seed) =>
  layers(
    0.26,
    [whoosh(0.14, { from: 1500, to: 5200, width: 0.5, seed }), 0, 1],
    [metal(high, 0.2, 0.035), 0.03, 0.16],
  );
const magic = (time, from, to, seed) =>
  layers(
    time + 0.1,
    [
      tone(
        time,
        (t) => from + (to - from) * (t / time) ** 0.5,
        [
          [1, 0.5],
          [1.5, 0.25],
          [2.02, 0.2],
        ],
        (t) => fade(t, time, 0.004, time * 0.22),
      ),
      0,
      0.7,
    ],
    [whoosh(time, { from: 900, to: 3000, seed }), 0, 0.6],
  );
const string = (low, seed) =>
  layers(
    0.34,
    [
      tone(
        0.2,
        () => low,
        [
          [1, 0.5],
          [2, 0.3],
          [3, 0.16],
        ],
        (t) => fade(t, 0.2, 0.001, 0.028),
      ),
      0,
      0.8,
    ],
    [whoosh(0.24, { from: 3800, to: 1300, width: 0.4, seed }), 0.01, 0.8],
  );
/** A bird of prey, far away. */
const cry = () =>
  tone(
    0.7,
    (t) => 2100 - 900 * t + 60 * Math.sin(t * 95),
    [
      [1, 0.5],
      [2, 0.22],
      [3, 0.1],
    ],
    (t) => Math.min(1, t / 0.04) * fade(t, 0.7, 0.02, 0.2),
  );

export const skillSounds = {
  bolt: () => magic(0.24, 520, 900, 61),
  orb: () =>
    layers(0.6, [magic(0.42, 300, 700, 62), 0, 1], [chime([76, 83], 0.05, 0.4, 0.09), 0.02, 0.4]),
  'blade-1': () => blade(2900, 63),
  'blade-2': () => blade(3300, 64),
  'blade-3': () => layers(0.42, [blade(2700, 65), 0, 1], [blade(3500, 66), 0.07, 0.9]),
  arrow: () => string(180, 67),
  'strong-arrow': () =>
    layers(0.5, [string(140, 68), 0, 1], [slash(500, 2600, 0.26, 2600, 69), 0.02, 0.6]),
  spark: () =>
    layers(0.45, [chime([84, 91], 0.04, 0.34, 0.07), 0, 0.8], [magic(0.2, 700, 1100, 70), 0, 0.4]),
  heal: () => room(chime([74, 78, 81, 86], 0.06, 0.7, 0.16), { amount: 0.4 }),

  // Cast 1000. Bolts into the sword at 560 and 800, on the enemies at 1000, 1150, 1300. Down at 1590
  stormfall: () =>
    room(
      layers(
        3.6,
        [charge(1, 70, 620, 71), 0, 0.8],
        [thunder(0.8, 72), 0.56, 0.6],
        [thunder(0.8, 73), 0.8, 0.7],
        [thunder(0.9, 74), 1, 0.9],
        [thunder(0.9, 75), 1.15, 0.9],
        [thunder(0.9, 76), 1.3, 0.9],
        [whoosh(0.34, { from: 700, to: 3000, seed: 77 }), 1.28, 0.8],
        [boom(2, 78), 1.59, 1.4],
        [thunder(1.9, 79), 1.59, 1.6],
        [metal(1100, 1.2, 0.2), 1.59, 0.3],
      ),
      { size: 1.6, amount: 0.3 },
    ),
  // Cast 340. Ice at 340 and 510, it breaks at 840
  'frost-ring': () =>
    room(
      layers(
        2,
        [charge(0.34, 400, 1500, 81), 0, 0.5],
        [chime([88, 95, 100], 0.03, 0.5, 0.1), 0.34, 0.45],
        [crackle(0.2, 0.05, 3600, 82), 0.34, 1],
        [crackle(0.24, 0.06, 4200, 83), 0.51, 1.1],
        [thump(170, 60, 0.3, 0.06), 0.51, 0.7],
        [glass(1, 84), 0.84, 1.3],
        [boom(1, 85), 0.84, 0.7],
      ),
      { size: 1.3, amount: 0.35 },
    ),
  // Cast 1100. Meteors at 1100, 1250, 1400. The star at 1680
  'falling-star': () =>
    room(
      layers(
        3.9,
        [charge(1.1, 90, 540, 91), 0, 0.8],
        [chime([57, 64, 69, 76], 0.2, 1, 0.35), 0.2, 0.4],
        [boom(1, 92), 1.1, 0.9],
        [boom(1, 93), 1.25, 0.9],
        [boom(1, 94), 1.4, 0.9],
        [whistle(0.44, 1700, 380), 1.24, 0.5],
        [whoosh(0.44, { from: 2600, to: 300, seed: 95, peak: 0.9 }), 1.24, 1],
        [boom(2, 96), 1.68, 1.7],
        [crackle(1.6, 0.4, 900, 97), 1.8, 0.35],
      ),
      { size: 1.7, amount: 0.32 },
    ),
  // Cast 220. Cuts at 220, 310, 400, 530
  'twin-fang': () =>
    room(
      layers(
        1.3,
        [charge(0.22, 500, 1400, 101), 0, 0.4],
        [whoosh(0.4, { from: 600, to: 3600, seed: 102 }), 0.2, 0.7],
        [blade(2700, 103), 0.22, 0.8],
        [blade(3000, 104), 0.31, 0.8],
        [blade(3300, 105), 0.4, 0.8],
        [blade(2500, 106), 0.53, 1.1],
        [thump(200, 60, 0.3, 0.06), 0.53, 0.8],
      ),
      { size: 1, amount: 0.25 },
    ),
  // Cast 900. A cut every 100 from 900, the bloom at 1900
  'petal-waltz': () =>
    room(
      layers(
        3.7,
        [charge(0.9, 260, 900, 111), 0, 0.45],
        [chime([69, 74, 76, 81, 86], 0.15, 0.8, 0.2), 0.06, 0.45],
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => [
          blade(2500 + 210 * n, 112 + n),
          0.9 + n * 0.1,
          0.8,
        ]),
        [metal(3100, 0.7, 0.2), 1.72, 0.35],
        [boom(2, 121), 1.9, 1.1],
        [slash(900, 5000, 0.4, 2900, 122), 1.88, 1],
        [chime([74, 78, 81, 86, 90, 93], 0.05, 1.2, 0.3), 1.94, 0.55],
      ),
      { size: 1.5, amount: 0.35 },
    ),
  // Cast 480, then everything at once
  'piercing-arrow': () =>
    room(
      layers(
        1.9,
        [charge(0.48, 240, 1300, 131), 0, 0.7],
        [string(120, 132), 0.48, 1],
        [whoosh(0.6, { from: 5000, to: 500, width: 0.8, peak: 0.08, seed: 133 }), 0.48, 1.4],
        [boom(1, 134), 0.48, 0.9],
        [whistle(0.5, 2400, 700), 0.5, 0.3],
      ),
      { size: 1.3, amount: 0.3 },
    ),
  // Cast 900. Arrows every 120 from 900, the dive at 1900
  'spirit-falcon': () =>
    room(
      layers(
        3.6,
        [charge(0.9, 200, 800, 141), 0, 0.55],
        [cry(), 0.34, 0.5],
        [string(140, 142), 0.9, 0.8],
        ...[0, 1, 2, 3, 4, 5].map((n) => [string(210 + 12 * n, 143 + n), 0.94 + n * 0.12, 0.55]),
        [cry(), 1.45, 0.45],
        [whoosh(0.4, { from: 600, to: 4200, seed: 150, peak: 0.9 }), 1.52, 1.1],
        [boom(2, 151), 1.92, 1.4],
        [whoosh(0.9, { from: 2800, to: 300, seed: 152, peak: 0.1 }), 1.94, 0.8],
      ),
      { size: 1.6, amount: 0.32 },
    ),
  // Cast 360. Waves at 360, 510, 660
  'radiant-pulse': () =>
    room(
      layers(
        2,
        [charge(0.36, 300, 900, 161), 0, 0.4],
        [chime([74, 81], 0.02, 0.6, 0.16), 0.36, 0.6],
        [chime([78, 85], 0.02, 0.6, 0.16), 0.51, 0.6],
        [chime([81, 86, 90, 93], 0.03, 0.9, 0.24), 0.66, 0.7],
        [boom(1, 162), 0.66, 0.7],
      ),
      { size: 1.4, amount: 0.4 },
    ),
  // Cast 1000. Light at 1000, 1190, 1380, 1570, 1760. The bloom at 1980
  'lotus-sanctuary': () =>
    room(
      layers(
        4,
        [charge(1, 150, 520, 171), 0, 0.4],
        [chime([62, 69, 74, 78], 0.22, 1.3, 0.45), 0.08, 0.5],
        ...[81, 83, 85, 86, 90].map((midi, n) => [
          chime([midi, midi + 5], 0.03, 0.6, 0.16),
          1 + n * 0.19,
          0.5,
        ]),
        [boom(2, 172), 1.98, 1],
        [chime([74, 78, 81, 86, 90, 93, 98], 0.06, 1.6, 0.45), 1.98, 0.7],
      ),
      { size: 1.8, amount: 0.42 },
    ),
};
