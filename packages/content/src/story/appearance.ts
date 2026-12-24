import type { Appearance, AppearancePart } from '@astraria/shared';

/** The colours of the character sheets. */
export const ORIGINAL = 'original';

export interface Swatch {
  id: string;
  name: string;
  /** From dark to light, like the materials in assets-source/heroes. Empty for the original. */
  ramp: readonly string[];
}

const swatch = (id: string, name: string, ramp: string): Swatch => ({
  id,
  name,
  ramp: ramp.split(' ').map((colour) => `#${colour}`),
});
const original: Swatch = { id: ORIGINAL, name: 'Original', ramp: [] };

/** Only looks. No colour makes anyone stronger. */
export const swatches: Record<AppearancePart, readonly Swatch[]> = {
  hair: [
    original,
    swatch('midnight', 'Midnight', '0b0c1a 191b30 2a2e4a 414768 636b8e 97a1c0'),
    swatch('chestnut', 'Chestnut', '1a0f16 33201f 53352f 754d40 9e6f56 cb9a78'),
    swatch('sunlight', 'Sunlight', '4a2a18 7e4d20 b57c30 dcaa48 f4d57c fff3c4'),
    swatch('ember', 'Ember', '3a0d14 6c1a1c a33424 d05a34 ec8a54 ffc494'),
    swatch('blossom', 'Blossom', '551c40 8c3563 c05a88 e288ab f7b6cb ffe4ec'),
    swatch('ocean', 'Ocean', '0c1c44 163a70 24609c 3c8cc4 6cbce0 b4e6f4'),
    swatch('snow', 'Snow', '3b3860 69668f 9b99bd c8c8df e8e9f4 ffffff'),
  ],
  skin: [
    original,
    swatch('porcelain', 'Porcelain', '7a3e44 b06a64 dc9c88 f6ccb4 ffe6d6 fff8f0'),
    swatch('honey', 'Honey', '552218 8a4a2c b87444 dea068 f2c890 fee6bc'),
    swatch('bronze', 'Bronze', '3e1815 6c3423 965434 bc7a4c d9a070 f0c89c'),
    swatch('umber', 'Umber', '24100f 452219 683826 8a5236 aa7250 cc9a78'),
  ],
  eyes: [
    original,
    swatch('sapphire', 'Sapphire', '4fb4ff'),
    swatch('emerald', 'Emerald', '5fe07a'),
    swatch('amber', 'Amber', 'ffb838'),
    swatch('ruby', 'Ruby', 'f0485c'),
    swatch('amethyst', 'Amethyst', 'b46cff'),
  ],
  outfit: [
    original,
    swatch('azure', 'Azure', '0b0f34 131a55 1c2f82 2549a8 3a6fcf 6fa3ee'),
    swatch('crimson', 'Crimson', '2a0814 520f20 86182c b32c38 d8544e f4957c'),
    swatch('forest', 'Forest', '0b1f1c 153a2d 22593f 377c52 5ba36c 96cf90'),
    swatch('violet', 'Violet', '150a34 28145a 402187 5d35b2 8458d8 b592f4'),
    swatch('rose', 'Rose', '5e1c42 97406a cb668f ee93b3 fbc2d3 ffecf1'),
    swatch('shadow', 'Shadow', '0c0c16 1a1a2a 2c2c42 45455e 686884 9a9ab4'),
  ],
};

export const originalLook: Appearance = {
  hair: ORIGINAL,
  skin: ORIGINAL,
  eyes: ORIGINAL,
  outfit: ORIGINAL,
};

export const isKnownLook = (look: Appearance): boolean =>
  (Object.keys(swatches) as AppearancePart[]).every((part) =>
    swatches[part].some(({ id }) => id === look[part]),
  );
