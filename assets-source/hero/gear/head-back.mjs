// Headgear and capes.
import { glow, gold, navy, plum, steel, teal, violet } from '../materials.mjs';

/** The helm of the Tidewardens: a browband with a crest, and fins like a flying fish. */
export function tideHelm(rig) {
  const [x, y, z] = rig.joints.head;
  const cap = [
    [y + 13, 1.5, 1.5, z - 1, x],
    [y + 11.4, 7.4, 7.2, z - 0.8, x],
    [y + 7, 11.8, 11.4, z - 0.3, x],
    [y + 2.8, 12.7, 12.3, z, x],
  ];
  rig.add(
    [0, 0, 0],
    () => {
      // Open over the face, low at the neck
      const covers = (a, h) => h > y + 3.6 || Math.abs(a) > 1.05;
      rig.wrap([...cap, [y - 3.4, 12.4, 12, z, x]], steel, {
        covers,
        light: (a) => (Math.abs(a) < 0.12 ? 0.14 : 0),
      });
      rig.wrap(cap, gold, {
        covers: (a, h) => h < y + 5.4 && h > y + 3 && Math.abs(a) < 1.3,
        shadow: false,
      });
      if (rig.fy > -0.2) {
        const front = [x, y + 6, z + 12.4];
        rig.ball(front, 2.3, 2.7, gold);
        rig.ball(front, 1.2, 1.5, glow, { shadow: false });
      }
      const crest = [
        [x, y + 6.6, z + 10.6],
        [x, y + 16, z + 4],
        [x, y + 13, z - 8],
        [x, y + 4, z - 14],
      ].map((p) => rig.at(p));
      rig.painter.strand(crest, [0.7, 1.7, 2.3, 0.6], teal, {
        light: (t) => Math.sin(t * 34) * 0.12,
      });
    },
    { extra: 12 },
  );
  for (const side of [1, -1]) {
    const root = [x + side * 11.6, y + 3.6, z - 0.6];
    rig.add(
      root,
      () => {
        for (const [out, up, wide] of [
          [7, 9.6, 2],
          [7.6, 5.6, 1.8],
          [6.4, 2, 1.5],
        ]) {
          const [a, b] = [rig.at(root), rig.at([root[0] + side * out, root[1] + up, root[2] - 4])];
          rig.painter.strand(
            [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.4], b],
            [wide, wide * 0.9, 0.4],
            gold,
          );
        }
        rig.ball(root, 2.4, 2.6, steel);
      },
      { extra: 12 },
    );
  }
}

/** A wide hat that bends at the tip, with a small star of Lumen. */
export function stargazerHat(rig) {
  const [x, y, z] = rig.joints.head;
  const { wind = 0 } = rig.pose;
  rig.add(
    [0, 0, 0],
    () => {
      const middle = rig.at([x, y + 8.4, z - 0.4]);
      rig.painter.oval([middle[0], middle[1] + 1.1], 18.6, 6.6, 0, plum);
      rig.painter.oval(middle, 18.6, 6.4, 0, gold, { shadow: false });
      rig.painter.oval([middle[0], middle[1] - 0.2], 17.4, 5.5, 0, violet, {
        shadow: false,
        flat: 0.5,
      });
      const crown = [
        [y + 19, 4.4, 4.4, z - 2.4, x + 0.6],
        [y + 14, 7.8, 7.4, z - 1.2, x],
        [y + 8, 11.4, 9.4, z - 0.5, x],
      ];
      rig.wrap(crown, violet, { folds: (a, h) => Math.sin(h * 0.9 + a * 2) * 0.2 });
      rig.wrap(crown, gold, { covers: (_, h) => h < y + 10.8 && h > y + 8.4, shadow: false });
      // The tip falls to the back
      const tip = [
        [x + 0.6, y + 16, z - 2],
        [x + 2, y + 22, z - 4],
        [x + 5, y + 21.5, z - 10 - wind * 2],
        [x + 7, y + 17, z - 14 - wind * 3],
      ].map((p) => rig.at(p));
      rig.painter.strand(tip, [4.8, 3.6, 2.4, 1.2], violet);
      rig.painter.oval(tip[3], 2.2, 2.2, 0, glow);
      if (rig.fy > -0.2) {
        const star = rig.at([x + 4, y + 9.6, z + 9.4]);
        rig.painter.oval(star, 2.4, 2.4, 0, gold);
        rig.painter.oval(star, 1.2, 1.2, 0, glow, { shadow: false });
      }
    },
    { extra: 13 },
  );
}

/** A cape on the back. It hangs down and flies when the hero runs. */
const cape =
  ({ to, wide, mat, lining, trim, clasp, ragged = 0 }) =>
  (rig) => {
    const { hip, chest, neck } = rig.joints;
    const { wind = 0 } = rig.pose;
    const up = hip[1] - 18.5;
    const end = to + up * 0.6 + wind * 5;
    const levels = [
      [39 + up, 5.4, 4.6, neck[2] - 0.4, neck[0]],
      [36.4 + up, 8.2, 6, chest[2] - 0.6, chest[0]],
      [25 + up, 8.4, 6.6, chest[2] * 0.4 - 0.8 - wind * 2.4],
      [end, wide, wide * 0.66 + wind * 2, -1.4 - wind * 7],
    ];
    const start = (y) => 1.5 + Math.max(0, 34 + up - y) * 0.012;
    const covers = (a, y) => Math.abs(a) > start(y) && y > end + ragged * Math.abs(Math.sin(a * 5));
    const folds = (a, y) => Math.sin(a * 8) * 0.42 * Math.min(1, (38 - y) / 16);
    // Seen from the front it is only what hangs behind the figure
    rig.add([0, 0, -1], () => rig.wrap(levels, lining, { covers, inside: true, folds }), {
      layer: 'back',
      extra: -10,
    });
    rig.add(
      [0, 20, -7],
      () => {
        rig.wrap(levels, mat, { covers, folds });
        rig.wrap(levels, trim, {
          covers: (a, y) => covers(a, y) && (y < end + 1.8 || Math.abs(a) < start(y) + 0.12),
          shadow: false,
        });
      },
      {
        extra: rig.fy < -0.1 ? 8 : Math.abs(rig.fy) <= 0.1 ? 0.5 : -20,
        layer: rig.fy > 0.1 ? 'back' : 'front',
      },
    );
    if (rig.fy > -0.2) {
      for (const side of [1, -1]) {
        const pin = [chest[0] + side * 6.4, 36.4 + up, chest[2] + 4.6];
        rig.add(pin, () => rig.ball(pin, 1.9, 1.9, clasp), { extra: 6 });
      }
    }
  };
export const seaCape = cape({
  to: 13,
  wide: 11,
  mat: teal,
  lining: navy,
  trim: gold,
  clasp: gold,
  ragged: 0,
});
export const tidewardenCloak = cape({
  to: 3.4,
  wide: 13.6,
  mat: navy,
  lining: plum,
  trim: gold,
  clasp: gold,
  ragged: 1.2,
});
