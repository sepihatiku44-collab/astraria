// Pella, the Harbor Guide: mint hair in two loose tails, a navy coat, a sailor's cap and a lantern.
// She never changes her clothes, so her layers are laid over each other here, not in the game.
import { belt, skirt, sleeves, torso, trousers } from './gear/body.mjs';
import { travelBoots, travelGloves } from './gear/hands-feet.mjs';
import { body, hair, head } from './figure.mjs';
import { coral, cream, darkLeather, glow, gold, linen, mint, navy } from './materials.mjs';
import { drawLayer, stack } from './rig.mjs';

const face = head({ eyes: '#d9762e', brow: '#3c7f84' });
const locks = hair({
  colour: mint,
  open: 1.32,
  fringe: (a) => 0.2 - 0.14 * Math.cos(a * 5) + 0.1 * Math.abs(a),
  tufts: [
    [[1, 8.4, 8.4], [-3.4, 1.6, 11.6], 2.7],
    [[4, 8, 8], [6.8, 1.8, 10], 2.5],
    [[-5, 7.6, 7.4], [-9.4, 1, 7.8], 2.5],
    [[-9, 3, 0], [-11.6, -9.6, 3], 2.7],
    [[9, 3, 0], [11.6, -9.6, 3], 2.7],
    [[-4, 0, -8], [-5, -9.6, -9.6], 4],
    [[4, 0, -8], [5, -9.6, -9.6], 4],
    // The two tails
    [[-10.6, 0, -5], [-16.6, -19, -4], 4.4],
    [[10.6, 0, -5], [16.6, -19, -4], 4.4],
  ],
});

function coat(rig) {
  const { hip, chest, neck } = rig.joints;
  const up = hip[1] - 18.5;
  trousers(rig, linen, 1, 0.6);
  skirt(rig, navy, {
    ...{ to: 9.4, wide: 9.6, trim: gold, folds: 0.3, lining: coral },
    covers: (a, y) => Math.abs(a) > 0.12 + Math.max(0, 20 + up - y) * 0.05,
  });
  rig.add(
    [0, 25, 0],
    () => {
      const levels = torso(rig, 1.2);
      rig.wrap(levels, navy, { folds: (a, y) => Math.sin(a * 5 + y * 0.5) * 0.1 });
      rig.wrap(levels, cream, { covers: (a, y) => Math.abs(a) < (y - 28 - up) * 0.07 });
      rig.wrap(levels, gold, {
        covers: (a, y) =>
          Math.abs(Math.abs(a) - 0.42) < 0.12 &&
          y < 31 + up &&
          Math.abs(((y - up) % 3.4) - 1.6) < 0.9,
        shadow: false,
      });
    },
    { extra: 0.2 },
  );
  sleeves(rig, navy, { width: 1, end: 0.56, cuff: gold });
  belt(rig, darkLeather, 23.4);
  rig.add(
    [0, 37, 0],
    () => {
      const levels = [
        [40 + up, 4.6, 4.4, neck[2], neck[0]],
        [37.6 + up, 7.6, 6, chest[2], chest[0]],
        [34 + up, 8.8, 6.6, chest[2], chest[0]],
      ];
      rig.wrap(levels, cream, { covers: (a, y) => y > 34.4 + up || Math.abs(a) > 2.2 });
      rig.wrap(levels, navy, { covers: (_, y) => Math.abs(y - 35.6 - up) < 0.6, shadow: false });
      if (rig.fy > -0.2) {
        const knot = [0, 35.4 + up, chest[2] + 6.6];
        for (const side of [-1, 1]) {
          const [x, y] = rig.at(knot);
          rig.painter.oval([x + side * 2.6, y + 0.4], 2.7, 1.9, side * 24, coral);
        }
        rig.ball(knot, 1.3, 1.3, gold);
      }
    },
    { extra: 6 },
  );
}

function lantern(rig) {
  const { hand } = rig.pose.left;
  const place = [hand[0], hand[1] - 7, hand[2] + 0.6];
  rig.add(
    place,
    () => {
      const [x, y] = rig.at(place);
      const { painter } = rig;
      painter.limb([x, y - 6.4], [x, y - 4], 0.7, 0.7, darkLeather);
      painter.oval([x, y], 4, 4.6, 0, glow);
      painter.oval([x, y - 4], 3.4, 1.5, 0, gold);
      painter.oval([x, y + 4.2], 3.4, 1.4, 0, gold);
    },
    { extra: 2.4 },
  );
}

function cap(rig) {
  const [x, y, z] = rig.joints.head;
  rig.add(
    [0, 0, 0],
    () => {
      const [cx, cy] = rig.at([x, y + 10.6, z - 1.4]);
      rig.painter.oval([cx, cy + 1.4], 10, 4.8, 0, navy);
      rig.painter.oval([cx, cy - 0.4], 10.2, 4.2, 0, gold, { shadow: false });
      rig.painter.oval([cx, cy - 2.8], 11.8, 5.4, 0, cream);
      if (rig.fy > -0.2) {
        const badge = rig.at([x, y + 9.6, z + 8.4]);
        rig.painter.oval(badge, 2.1, 2.1, 0, gold);
        rig.painter.oval(badge, 1, 1, 0, glow, { shadow: false });
      }
    },
    { extra: 13 },
  );
  for (const side of [1, -1]) {
    const band = [x + side * 11.4, y - 0.6, z - 5];
    rig.add(band, () => rig.ball(band, 2.3, 2.3, coral), { extra: 6 });
  }
}

export const drawPella = (direction, pose) => {
  const draw = (base, item) => drawLayer(base, item, direction, pose);
  const things = [coat, travelBoots, travelGloves].map((item) => draw(body, item));
  const [clothes, boots, gloves] = things;
  return stack([
    ...things.map(({ back }) => back),
    ...[draw(body, null).base, boots.front, clothes.front, gloves.front],
    ...[draw(body, lantern).front, draw(face, null).base, draw(face, locks).front],
    draw(face, cap).front,
  ]);
};
