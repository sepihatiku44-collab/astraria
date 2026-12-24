import type { Appearance, AppearancePart } from '@aetheria/shared';

export interface LookOption {
  id: string;
  name: string;
  /** Colours from dark to light. Shapes have none. */
  ramp?: readonly string[];
}
const shape = (id: string, name: string): LookOption => ({ id, name });
const colour = (id: string, name: string, ramp: string): LookOption => ({
  ...{ id, name },
  ramp: ramp.split(' ').map((hex) => `#${hex}`),
});

/**
 * What a player can choose for their hero. The first of each colour is the one in the pictures, and
 * has the same ramp as in assets-source/hero/materials.mjs: the game swaps it for the others.
 */
export const LOOKS: Record<AppearancePart, readonly LookOption[]> = {
  face: [
    shape('face-calm', 'Calm'),
    shape('face-lively', 'Lively'),
    shape('face-gentle', 'Gentle'),
    shape('face-bold', 'Bold'),
  ],
  hair: [
    shape('hair-windblown', 'Windblown'),
    shape('hair-bob', 'Bob'),
    shape('hair-flowing', 'Flowing'),
    shape('hair-twin-tails', 'Twin tails'),
    shape('hair-spiky', 'Spiky'),
    shape('hair-ponytail', 'Ponytail'),
  ],
  hairColour: [
    colour('honey', 'Honey', '4e2722 7e4530 b8733e e3a354 f9d081 ffefb8'),
    colour('chestnut', 'Chestnut', '2e1618 4c2622 733c2c 9c5c3c c48758 eabb8a'),
    colour('raven', 'Raven', '14121f 23223a 353855 4e5678 7683a6 b4c0dc'),
    colour('silver', 'Silver', '4a4a62 6c7088 9298b0 b9c1d2 dde4ee ffffff'),
    colour('coral', 'Coral', '581c24 8c2f30 c04e3e e67a56 fba884 ffd8c0'),
    colour('rose', 'Rose', '5e2348 903a68 c65c88 ea88aa fbb6cc ffe4ec'),
    colour('lavender', 'Lavender', '382858 563f86 7a60b2 a088d6 c6b4f0 ebe2ff'),
    colour('sky', 'Sky', '1c3460 2c5490 427cba 66a8dc 9cd2f4 daf2ff'),
    colour('mint', 'Mint', '14443e 206a58 389478 62bc98 9ae0bc d8fae4'),
  ],
  skin: [
    colour('peach', 'Peach', '6b3338 9c5548 c98465 e8ab82 f8cda6 fee4c8'),
    colour('porcelain', 'Porcelain', '78424e a86a70 d29c98 eec4b8 fbe0d4 fff2ea'),
    colour('honeyed', 'Honeyed', '5e2e2c 8a4c38 b67650 d69c6a ecbe8a f8d8ac'),
    colour('bronze', 'Bronze', '4a2428 703c32 985c42 bc8058 d8a274 ecc296'),
    colour('umber', 'Umber', '341a20 522c2a 744236 965e46 b67c5a d09c76'),
    colour('ebony', 'Ebony', '22121a 382022 503030 6c443a 885c48 a67a5e'),
  ],
  eyes: [
    colour('lagoon', 'Lagoon', '2f9fb4'),
    colour('sky', 'Sky', '4a86e0'),
    colour('leaf', 'Leaf', '4c9c4a'),
    colour('amber', 'Amber', 'd08a2c'),
    colour('chestnut', 'Chestnut', '8c5434'),
    colour('violet', 'Violet', '8c5cc8'),
    colour('rose', 'Rose', 'd4527c'),
    colour('silver', 'Silver', '8a94a8'),
  ],
};

export const optionOf = (part: AppearancePart, id: string) =>
  LOOKS[part].find((option) => option.id === id);

/** The browser can send anything. Only what the game really has is a look. */
export const isKnownLook = (look: Appearance) =>
  (Object.keys(LOOKS) as AppearancePart[]).every((part) => optionOf(part, look[part]));
