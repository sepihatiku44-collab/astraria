// What is held: weapons in the right hand, shields on the left arm.
import { blade, darkLeather, glow, gold, leather, navy, steel, teal, wood } from '../materials.mjs';

/** A point from the hand along the weapon. */
function along({ hand, aim, rise }, far) {
  return [
    hand[0] + Math.sin(aim) * Math.cos(rise) * far,
    hand[1] + Math.sin(rise) * far,
    hand[2] + Math.cos(aim) * Math.cos(rise) * far,
  ];
}
/** Flat places around the line of a weapon as it is seen: [how far along, how far to the side]. */
function outline(rig, points) {
  const { right } = rig.pose;
  const [a, b] = [rig.at(along(right, 0)), rig.at(along(right, 10))];
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (long < 1.2) return null; // points at the camera
  const [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  return points.map(([far, side]) => {
    const [x, y] = rig.at(along(right, far));
    return [x + nx * side, y + ny * side];
  });
}

const sword =
  ({ length, wide, guard, grip, mat, gem, rune }) =>
  (rig) => {
    const { right } = rig.pose;
    rig.add(
      along(right, length * 0.4),
      () => {
        const { painter } = rig;
        rig.limb(along(right, -grip), along(right, 3), 1.2, 1.2, leather);
        rig.ball(along(right, -grip), 1.7, 1.7, gold);
        const edge = outline(rig, [
          [3.4, wide],
          [length - wide * 2, wide * 1.06],
          [length, 0],
          [length - wide * 2, -wide * 1.06],
          [3.4, -wide],
        ]);
        if (edge) {
          painter.shape(edge, mat, { bevel: wide * 0.9 });
          if (rune)
            painter.shape(
              outline(rig, [
                [6, 0.9],
                [length * 0.72, 0.8],
                [length * 0.72, -0.8],
                [6, -0.9],
              ]),
              rune,
              { bevel: 1, shadow: false },
            );
          const [p, q] = outline(rig, [
            [3.4, guard],
            [3.4, -guard],
          ]);
          painter.limb(p, q, 1.5, 1.5, gold);
        }
        if (gem) rig.ball(along(right, 3.4), 1.6, 1.6, gem, { shadow: false });
      },
      { extra: 1.2, layer: 'auto' },
    );
  };
export const harborBlade = sword({ length: 25, wide: 2, guard: 4, grip: 3, mat: blade });
export const tidebreaker = sword({
  length: 35,
  wide: 3.7,
  guard: 6,
  grip: 6,
  mat: steel,
  gem: glow,
  rune: glow,
});

/** A staff with a lantern of Lumen in a golden crescent. */
export function wellStaff(rig) {
  const right = { ...rig.pose.right };
  // Held upright while standing
  if (right.rise < -0.3) right.rise = 1.25;
  rig.add(
    along(right, 6),
    () => {
      rig.limb(along(right, -14), along(right, 20), 1.3, 1.3, wood);
      rig.limb(along(right, 16), along(right, 18), 1.9, 1.9, gold);
      const center = rig.at(along(right, 25));
      rig.painter.oval(center, 6, 6, 0, gold, {
        cut: (u, v) => Math.hypot(u * 1.25, (v + 0.3) * 1.25) < 0.9,
      });
      rig.painter.oval([center[0], center[1] - 0.8], 3, 3.4, 0, glow);
    },
    { extra: 1.4, layer: 'auto' },
  );
}

/** Shields look outwards from the left arm. */
function shield(rig, { wide, high, draw }) {
  const { hand } = rig.pose.left;
  const place = [hand[0] - 2.4, hand[1] + 2, hand[2] + 0.6];
  const outward = rig.near([-1, 0, 0.4]) / Math.hypot(1, 0.4);
  rig.add(
    place,
    () => draw(rig.at(place), Math.max(1.9, Math.abs(outward) * wide), high, outward > -0.1),
    {
      ...{ extra: 2.4, layer: 'auto' },
    },
  );
}
export const sunBuckler = (rig) =>
  shield(rig, {
    ...{ wide: 7, high: 7.4 },
    draw([x, y], wide, high, front) {
      const { painter } = rig;
      painter.oval([x, y], wide + 0.9, high + 0.9, 0, gold);
      painter.oval([x, y], wide, high, 0, front ? teal : leather, { shadow: false });
      if (!front || wide < 3) return;
      // Eight rays around a golden sun
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ray = (far) => [x + Math.cos(a) * wide * far, y + Math.sin(a) * high * far];
        painter.limb(ray(0.3), ray(0.78), 0.9, 0.5, gold, { shadow: false });
      }
      painter.oval([x, y], wide * 0.4, high * 0.4, 0, gold);
    },
  });
export const tideShield = (rig) =>
  shield(rig, {
    ...{ wide: 8.4, high: 12.4 },
    draw([x, y], wide, high, front) {
      const { painter } = rig;
      const kite = (w, h) =>
        [
          [-1, -0.74],
          [-0.5, -0.94],
          [0, -1],
          [0.5, -0.94],
          [1, -0.74],
          [0.94, 0.05],
          [0.5, 0.66],
          [0, 1],
          [-0.5, 0.66],
          [-0.94, 0.05],
        ].map(([u, v]) => [x + u * w, y + v * h]);
      painter.shape(kite(wide + 1.2, high + 1.2), front ? steel : gold, { bevel: 2 });
      painter.shape(kite(wide - 0.6, high - 0.8), front ? navy : darkLeather, {
        bevel: 3,
        shadow: false,
      });
      if (!front || wide < 3.4) return;
      painter.limb([x, y - high * 0.8], [x, y + high * 0.76], 0.8, 0.6, gold, { shadow: false });
      painter.strand(
        [
          [x - wide * 0.7, y - 1],
          [x - wide * 0.3, y - 4],
          [x, y - 1],
          [x + wide * 0.35, y + 1.6],
          [x + wide * 0.75, y - 2],
        ],
        [0.8, 0.9, 0.8],
        gold,
        { shadow: false },
      );
      painter.oval([x, y - 1], wide * 0.34, 3, 0, gold);
      painter.oval([x, y - 1], wide * 0.2, 1.8, 0, glow, { shadow: false });
    },
  });
