// Short sounds for actions. Every function returns one channel.
import { chime, crackle, layers, metal, slash, thump } from './parts.mjs';
import { skillSounds } from './skills.mjs';
import { band, fade, make, noiseSource, room, tone, whoosh } from './synth.mjs';

/** Follows the timing of the skill: 360 ms gathering, turns at 360, 480 and 600 ms, blow at 840 ms. */
function cleave() {
  const gather = tone(
    0.42,
    (t) => 180 + 900 * (t / 0.42) ** 2,
    [
      [1, 0.5],
      [2, 0.3],
      [3.01, 0.2],
    ],
    (t) => (t / 0.42) ** 2 * Math.min(1, (0.42 - t) / 0.03),
  );
  const blast = make(
    1.1,
    (
      (noise) => (t) =>
        noise() * fade(t, 1.1, 0.004, 0.13)
    )(noiseSource(21)),
  );
  const dry = layers(
    2.1,
    [gather, 0, 0.35],
    [chime([74, 78, 81, 86], 0.07, 0.5, 0.12), 0.02, 0.4],
    [whoosh(0.2, { from: 700, to: 2600, seed: 11 }), 0.33, 0.9],
    [whoosh(0.2, { from: 850, to: 3000, seed: 12 }), 0.45, 0.95],
    [whoosh(0.22, { from: 1000, to: 3600, seed: 13 }), 0.57, 1],
    [whoosh(0.2, { from: 2400, to: 500, seed: 14, peak: 0.8 }), 0.68, 0.7],
    [thump(190, 38, 0.9, 0.16), 0.84, 1.2],
    [band(blast, (t) => 300 + 2600 * Math.exp(-t * 6), 0.9), 0.84, 1.1],
    [metal(1240, 0.9, 0.16), 0.84, 0.3],
    [chime([86, 93, 98], 0.05, 0.9, 0.22), 0.9, 0.3],
  );
  return room(dry, { size: 1.5, amount: 0.35 });
}

export const effects = {
  ...skillSounds,
  'slash-1': () => slash(900, 2600, 0.19, 1900, 1),
  'slash-2': () => slash(1100, 3000, 0.18, 2150, 2),
  'slash-3': () => slash(600, 2300, 0.27, 1600, 3),
  cleave,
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
  talk: () => chime([74, 78], 0.05, 0.16, 0.04),
  /** The lid of a crate, then something shiny inside. */
  crate: () =>
    room(
      layers(
        1,
        [thump(210, 90, 0.16, 0.04), 0, 0.9],
        [crackle(0.14, 0.03, 1100, 32), 0.02, 0.8],
        [chime([81, 86, 90], 0.06, 0.6, 0.14), 0.12, 0.5],
      ),
      { amount: 0.25 },
    ),
  waystone: () =>
    room(
      layers(
        2.8,
        [thump(90, 40, 0.8, 0.3), 0, 0.9],
        [whoosh(1, { from: 300, to: 3200, seed: 33, peak: 0.7 }), 0, 0.5],
        [chime([57, 64, 69, 76, 81, 88], 0.14, 1.6, 0.5), 0.3, 0.7],
      ),
      { size: 1.8, amount: 0.5 },
    ),
  /** A cork, then three gulps. */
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
  'captain-attack': () =>
    layers(
      0.8,
      [whoosh(0.26, { from: 300, to: 1500, seed: 34 }), 0, 0.8],
      [thump(120, 34, 0.6, 0.16), 0.12, 1.3],
      [crackle(0.3, 0.06, 700, 35), 0.12, 1.1],
    ),
  'captain-defeated': () =>
    room(
      layers(
        1.8,
        [crackle(0.6, 0.18, 900, 36), 0, 1],
        [thump(150, 36, 0.9, 0.24), 0.1, 1],
        [crackle(0.5, 0.14, 1600, 37), 0.4, 0.7],
        [chime([69, 74, 78, 81], 0.1, 0.8, 0.2), 0.7, 0.4],
      ),
      { amount: 0.35 },
    ),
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
