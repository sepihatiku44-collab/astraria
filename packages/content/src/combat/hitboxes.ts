import type { HitboxDefinition } from '@astraria/shared';
import { actorAssets } from '../assets/actors';
import { heroAssets } from '../assets/heroes';
import { storyAssets } from '../assets/story';

type HitRules = Omit<HitboxDefinition, 'x' | 'y' | 'width' | 'height'>;

function rule(
  id: string,
  activeMs: number,
  staggerMs: number,
  poiseDamage: number,
  [x, up]: [number, number],
  flight: HitRules['flight'] = null,
): HitRules {
  return { id, activeMs, staggerMs, poiseDamage, knockback: { x, up }, flight };
}

/** What each hit does. Its size and place belong to the picture: see HITBOXES in ../assets. */
const rules: readonly HitRules[] = [
  rule('warrior-slash-1', 80, 240, 10, [50, 0]),
  rule('warrior-slash-2', 80, 240, 10, [60, 0]),
  rule('warrior-slash-3', 100, 420, 20, [150, 170]),
  // One turn of Cleave: both sides, and it keeps enemies in the air for the next turn
  rule('warrior-cleave', 80, 420, 5, [18, 110]),
  rule('warrior-cleave-burst', 120, 620, 30, [170, 260]),
  // The bolts of an ultimate hold everyone in place until the last blow
  rule('warrior-storm-bolt', 90, 520, 0, [8, 130]),
  rule('warrior-storm-slam', 130, 900, 60, [210, 320]),

  rule('mage-bolt', 80, 220, 8, [50, 0], { speed: 430, lifeMs: 460 }),
  rule('mage-orb', 100, 420, 20, [140, 170], { speed: 380, lifeMs: 560 }),
  rule('mage-frost', 90, 600, 5, [6, 0]),
  rule('mage-frost-wide', 90, 600, 5, [6, 0]),
  rule('mage-frost-shatter', 140, 700, 30, [150, 240]),
  rule('mage-meteor', 90, 520, 0, [10, 120]),
  rule('mage-star', 180, 950, 60, [220, 340]),

  rule('assassin-fang-1', 70, 200, 7, [40, 0]),
  rule('assassin-fang-2', 70, 200, 7, [44, 0]),
  rule('assassin-fang-3', 90, 380, 16, [130, 150]),
  rule('assassin-twin-fang', 70, 420, 6, [90, 60]),
  rule('assassin-petal-cut', 60, 460, 0, [0, 60]),
  rule('assassin-petal-bloom', 180, 900, 60, [170, 330]),

  rule('archer-arrow', 70, 200, 8, [46, 0], { speed: 620, lifeMs: 400 }),
  rule('archer-strong-arrow', 80, 420, 20, [170, 130], { speed: 700, lifeMs: 420 }),
  rule('archer-beam', 90, 520, 16, [130, 90]),
  rule('archer-arrow-rain', 80, 420, 0, [6, 40]),
  rule('archer-falcon-dive', 200, 900, 60, [230, 300]),

  rule('priest-spark', 80, 220, 8, [44, 0], { speed: 400, lifeMs: 460 }),
  rule('priest-blossom', 100, 420, 18, [130, 160], { speed: 340, lifeMs: 560 }),
  rule('priest-pulse', 90, 380, 8, [70, 80]),
  rule('priest-pulse-wide', 160, 620, 25, [190, 200]),
  rule('priest-lotus-light', 90, 480, 0, [0, 40]),
  rule('priest-lotus-bloom', 180, 900, 60, [180, 300]),

  rule('mossling-headbutt', 220, 260, 0, [120, 120]),
  rule('thornling-slam', 200, 420, 0, [230, 190]),
];

const boxes = new Map(
  [actorAssets, storyAssets, ...Object.values(heroAssets)].flatMap(({ sprites }) =>
    sprites.flatMap(({ hitboxes: places }) => Object.entries(places)),
  ),
);

export const hitboxes: readonly HitboxDefinition[] = rules.map((entry) => {
  const box = boxes.get(entry.id);
  if (!box) throw new Error(`No picture says where "${entry.id}" hits`);
  return { ...entry, ...box };
});
