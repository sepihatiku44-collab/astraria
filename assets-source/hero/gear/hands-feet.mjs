// Gloves and boots.
import {
  char,
  cream,
  darkLeather,
  gold,
  leather,
  magma,
  night,
  scarlet,
  silver,
  snow,
  steel,
  violet,
} from '../materials.mjs';
import { between } from '../rig.mjs';

const glove =
  (hand, cuff, { rim, wide = 0 }) =>
  (rig) => {
    for (const { shoulder, elbow, hand: end } of rig.joints.arms) {
      rig.add(
        between(shoulder, end, 0.75),
        () => {
          const wrist = between(elbow, end, 0.84);
          if (rim)
            rig.limb(
              between(elbow, end, 0.34),
              between(elbow, end, 0.42),
              3.6 + wide,
              3.5 + wide,
              rim,
            );
          rig.limb(between(elbow, end, 0.5), wrist, 3.3 + wide, 2.5, cuff);
          rig.ball(end, 2.7, 2.7, hand);
        },
        { extra: 0.6 },
      );
    }
  };
export const travelGloves = glove(leather, leather, { rim: cream });
export const tideGauntlets = glove(darkLeather, steel, { rim: gold, wide: 0.6 });
export const dawnGloves = glove(snow, snow, { rim: gold, wide: 0.2 });
export const emberClaws = glove(char, scarlet, { rim: gold, wide: 0.9 });
export const moonGloves = glove(night, violet, { rim: silver, wide: 0.2 });

/** Shoes are big and round: they give the small figure a firm stand. */
function boot(rig, { shaft, foot, sole, rim, high = 0.72, plate, knee: cap = gold }) {
  for (const { knee, ankle } of rig.joints.legs) {
    const side = Math.sign(ankle[0]);
    const heel = [ankle[0], ankle[1] - 0.6, ankle[2] - 0.8];
    const toe = [ankle[0] + side * 0.9, ankle[1] - 1.1, ankle[2] + 4.4];
    const top = between(ankle, knee, high);
    rig.add(
      ankle,
      () => {
        rig.limb([heel[0], heel[1] - 1, heel[2]], [toe[0], toe[1] - 0.9, toe[2]], 3.2, 3.2, sole);
        rig.limb(top, ankle, 3.9, 3, shaft);
        rig.limb(heel, toe, 3, 3.1, foot, { shadow: false });
        if (rim) rig.limb(top, between(top, ankle, 0.16), 4.4, 4.2, rim);
        if (plate) {
          const front = between(knee, ankle, 0.2);
          rig.limb(
            [front[0], front[1], front[2] + 1.6],
            [ankle[0], ankle[1] + 1, ankle[2] + 1.2],
            2.8,
            2.2,
            plate,
            { shadow: false },
          );
          rig.ball([knee[0], knee[1], knee[2] + 1.8], 2.9, 2.9, cap);
          rig.ball([knee[0], knee[1] + 0.4, knee[2] + 2], 2.2, 2.2, plate, { shadow: false });
        }
      },
      { extra: -1.6 },
    );
  }
}
export const travelBoots = (rig) =>
  boot(rig, { shaft: leather, foot: leather, sole: darkLeather, rim: cream, high: 0.66 });
export const tideGreaves = (rig) =>
  boot(rig, { shaft: darkLeather, foot: steel, sole: gold, high: 0.9, plate: steel });
export const dawnBoots = (rig) =>
  boot(rig, { shaft: snow, foot: snow, sole: gold, rim: gold, high: 0.86 });
export const emberTreads = (rig) =>
  boot(rig, { shaft: scarlet, foot: char, sole: gold, high: 0.92, plate: char, knee: magma });
export const moonSlippers = (rig) =>
  boot(rig, { shaft: night, foot: violet, sole: silver, rim: silver, high: 0.8 });
