// Colours follow the reference sheets of the heroes. Dark colours lean to blue, light ones to yellow.
import { material, outlineOf, rgb } from '../render/paint.mjs';

export const skin = material('6b2f33 a35645 d08a68 efb890 fcd9b6 fff0dc', { ambient: 0.52 });
export const steel = material('171a30 2c3352 4a5577 71809f 9dabc2 c9d4e0 f4f9fc', {
  shine: 0.55,
  ambient: 0.14,
});
export const gold = material('43201c 7d4a1c b57c28 dcab3e f6da78 fff8cc', {
  shine: 0.7,
  ambient: 0.2,
});
export const blueCloth = material('0b0f34 131a55 1c2f82 2549a8 3a6fcf 6fa3ee', { ambient: 0.2 });
export const darkCloth = material('10101c 1c1e33 2c3050 444a6e 666d92', { ambient: 0.34 });
export const leather = material('24120f 45241a 6d3e28 95603c c08a58', { shine: 0.3 });
export const darkLeather = material('140e14 2a1c20 45302e 664a40 8c6b58', { shine: 0.4 });
export const white = material('5a5a86 8c8cb4 bcbcd8 dfe0f0 f6f6fd ffffff', { ambient: 0.5 });
export const brownHair = material('1a0f16 33201f 53352f 754d40 9e6f56 cb9a78', {
  shine: 0.45,
  ambient: 0.38,
});
export const silverHair = material('3b3860 69668f 9b99bd c8c8df e8e9f4 ffffff', {
  shine: 0.35,
  ambient: 0.48,
});
export const lilacHair = material('3a2c62 665493 9786bf c3b5de e4dcf2 ffffff', {
  shine: 0.35,
  ambient: 0.48,
});
export const roseHair = material('5e2446 94426a cc688e f092ae fcbccb ffe6ea', {
  shine: 0.35,
  ambient: 0.46,
});
export const purpleCloth = material('150a34 28145a 402187 5d35b2 8458d8 b592f4');
export const greenCloth = material('0b1f1c 153a2d 22593f 377c52 5ba36c 96cf90');
export const pinkCloth = material('5e1c42 97406a cb668f ee93b3 fbc2d3 ffecf1', { ambient: 0.36 });
export const blackLeather = material('0e0c18 1c1a2c 312c48 4d4768 756e92', { shine: 0.4 });
export const wood = material('2a160f 4d2c18 7b4a26 a8713a d39f5c', { shine: 0.3 });

export const GOLD_LINE = ['#fff0a8', '#f0c84e', '#c98e2c'].map(rgb);
export const GOLD_DARK = ['#dcab3e', '#9a6420'].map(rgb);
export const SILVER_LINE = ['#ffffff', '#c0cbd9', '#8f9cb4'].map(rgb);

/** Colours that players may change get marks: one for each tone, and one for the line around it. */
const changeable = {
  ...{ skin, brownHair, silverHair, lilacHair, roseHair },
  ...{ blueCloth, purpleCloth, greenCloth, pinkCloth },
};
/** The brightest colour of the eyes of each hero. */
const EYES = ['#4fb4ff', '#b46cff', '#a35cf0', '#6fe06a', '#e0405a'];
const irisOf = ([r, g, b]) => [r * 0.55, g * 0.55, b * 0.62];

let nextMark = 1;
/** For the game: where the marks of each material begin, and the colours they stand for. */
export const paints = {};
for (const [name, mat] of Object.entries(changeable)) {
  mat.firstMark = nextMark;
  paints[name] = { first: nextMark, colours: [...mat.ramp, outlineOf(mat.ramp[0])] };
  nextMark += mat.ramp.length + 1;
}
for (const eyes of EYES) {
  const light = rgb(eyes);
  paints[eyes] = { first: nextMark, colours: [irisOf(light), light] };
  nextMark += 2;
}

/** The dark and the bright colour of an eye, with their marks if players may change them. */
export function eyePaint(eyes) {
  const light = rgb(eyes);
  const first = paints[eyes]?.first;
  return [irisOf(light), light].map((colour, i) =>
    Object.assign([...colour], { mark: first ? first + i : 0 }),
  );
}
