// Headgear and capes.
import {
  amber,
  char,
  cosmos,
  glow,
  gold,
  jade,
  lagoon,
  lilac,
  magma,
  mint,
  moonlight,
  navy,
  night,
  plum,
  russet,
  scarlet,
  silver,
  sky,
  snow,
  steel,
  teal,
  violet,
} from '../materials.mjs';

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
export const dawnMantle = cape({
  ...{ to: 9, wide: 12.4, mat: snow, lining: sky, trim: gold, clasp: amber, ragged: 3 },
});
export const emberCloak = cape({
  ...{ to: 4, wide: 13, mat: scarlet, lining: char, trim: gold, clasp: magma, ragged: 5 },
});
export const moonShawl = cape({
  ...{ to: 7, wide: 12.6, mat: violet, lining: night, trim: silver, clasp: moonlight, ragged: 2 },
});

export const swallowTails = cape({
  ...{ to: 8, wide: 10.4, mat: navy, lining: sky, trim: silver, clasp: glow, ragged: 6 },
});
export const bannerCloak = cape({
  ...{ to: 3, wide: 13.4, mat: scarlet, lining: char, trim: gold, clasp: gold, ragged: 2.4 },
});

/** A feather that bends: root, how far out, how far up, how wide. */
function feather(rig, root, side, [out, up, wide, back = -3], mat) {
  const tip = [root[0] + side * out, root[1] + up, root[2] + back];
  const middle = [root[0] + side * out * 0.62, root[1] + up * 0.36, root[2] + back * 0.5];
  rig.painter.strand(
    [root, middle, tip].map((p) => rig.at(p)),
    [wide * 0.8, wide, 0.5],
    mat,
  );
}

/** A band of gold with two wings that stand up over the ears. */
export function dawnDiadem(rig) {
  const [x, y, z] = rig.joints.head;
  const band = [
    [y + 7.4, 11.4, 11, z - 0.3, x],
    [y + 4.6, 12.2, 11.8, z, x],
  ];
  rig.add(
    [0, 0, 0],
    () => {
      rig.wrap(band, gold, { light: (a) => (Math.abs(Math.sin(a * 6)) < 0.2 ? -0.16 : 0) });
      if (rig.fy <= -0.2) return;
      const front = [x, y + 7.2, z + 12];
      rig.ball(front, 2.6, 3.2, gold);
      rig.ball(front, 1.4, 1.9, amber, { shadow: false });
    },
    { extra: 12 },
  );
  for (const side of [1, -1]) {
    const root = [x + side * 9.6, y + 8.4, z - 1];
    rig.add(
      root,
      () => {
        for (const [shape, mat] of [
          [[15, 6.4, 2.4], sky],
          [[13.4, 10.6, 2.8], snow],
          [[10, 14.4, 2.8], snow],
          [[5.6, 16, 2.4], snow],
        ])
          feather(rig, root, side, shape, mat);
        rig.ball(root, 2.4, 2.4, gold);
        rig.ball(root, 1.2, 1.2, amber, { shadow: false });
      },
      { extra: 12.4 },
    );
  }
}

/** A black helm with the horns of a wyrm. */
export function emberHorns(rig) {
  const [x, y, z] = rig.joints.head;
  const cap = [
    [y + 13.4, 1.5, 1.5, z - 1, x],
    [y + 11.6, 7.6, 7.4, z - 0.8, x],
    [y + 7, 11.9, 11.5, z - 0.3, x],
    [y + 3, 12.8, 12.4, z, x],
  ];
  rig.add(
    [0, 0, 0],
    () => {
      // Points between the eyes and before the ears
      const low = (a) => y + 4.4 - 2.6 * Math.max(0, 1 - Math.abs(a) * 3.4);
      rig.wrap([...cap, [y - 4.4, 12.4, 12, z, x]], char, {
        covers: (a, h) =>
          h > low(a) || (Math.abs(a) > 1 && h > y - 4.4 + Math.abs(a - Math.sign(a) * 1.5) * 4),
        folds: (a, h) => Math.sin(h * 1.7 + Math.abs(a) * 3) * 0.16,
      });
      rig.wrap(cap, gold, {
        covers: (a, h) => h < low(a) + 1.9 && h > low(a) && Math.abs(a) < 1.2,
        shadow: false,
      });
      for (const back of [8, 1, -6]) {
        const root = [x, y + 12.6 - Math.abs(back - 1) * 0.3, z + back];
        rig.painter.strand(
          [rig.at(root), rig.at([x, root[1] + 5, z + back - 4])],
          [1.9, 0.4],
          scarlet,
        );
      }
      if (rig.fy <= -0.2) return;
      const gem = [x, y + 7.4, z + 11.6];
      rig.ball(gem, 2.1, 2.5, gold);
      rig.ball(gem, 1.2, 1.6, magma, { shadow: false });
    },
    { extra: 12 },
  );
  for (const side of [1, -1]) {
    const root = [x + side * 10.4, y + 7.6, z - 0.6];
    rig.add(
      root,
      () => {
        const horn = [
          [0, 0, 0],
          [6.4, 1.6, 0],
          [9.4, 8, 0.6],
          [6.8, 14.6, 2],
        ].map(([out, up, ahead]) => rig.at([root[0] + side * out, root[1] + up, root[2] + ahead]));
        rig.painter.strand(horn, [3.4, 2.9, 2, 0.4], gold, {
          light: (t) => Math.sin(t * 30) * 0.14,
        });
        rig.ball(root, 3.2, 3.2, char);
      },
      { extra: 12.4 },
    );
  }
}

/** A hood that is open around the face. */
const hood =
  ({ cloth, trim, inner, ears, mask, sleeps }) =>
  (rig) => {
    const [x, y, z] = rig.joints.head;
    const levels = [
      [y + 18.4, 1.4, 1.4, z - 1.4, x],
      [y + 15.6, 9.6, 9.2, z - 1.2, x],
      [y + 8.6, 13.8, 13.2, z - 0.8, x],
      [y, 14.8, 14, z - 0.8, x],
      [y - 9, 12.4, 11.6, z - 1.4, x],
    ];
    rig.add(
      [0, 0, 0],
      () => {
        // Open around the face, lower at the cheeks
        const covers = (a, h) => h > y + 6.4 - Math.abs(a) * 1.4 || Math.abs(a) > 1.02;
        rig.wrap(levels, cloth, { covers, folds: (a, h) => Math.sin(a * 6 + h * 0.3) * 0.12 });
        rig.wrap(levels, trim, {
          covers: (a, h) =>
            covers(a, h) &&
            (!covers(a - Math.sign(a) * 0.14, h) || (!covers(a, h - 1.5) && Math.abs(a) < 1.02)),
          shadow: false,
        });
        if (mask)
          rig.wrap(
            [
              [y - 3.4, 12.9, 12.6, z, x],
              [y - 11, 9, 8.6, z, x],
            ],
            mask,
            {
              covers: (a, h) => Math.abs(a) < 1.2 && h < y - 4.6 + Math.abs(a) * 1.6,
              folds: (a, h) => Math.sin(h * 1.4 + a) * 0.16,
            },
          );
        if (rig.fy <= -0.2) return;
        if (sleeps) {
          if (rig.fy < 0.3) return;
          // The face of a fox who sleeps, with a black nose at the edge
          for (const side of [1, -1]) {
            const eye = [
              [side * 6.4, 12.4],
              [side * 4.6, 11.2],
              [side * 2.8, 12.2],
            ].map(([dx, dy]) => rig.at([x + dx, y + dy, z + 9]));
            rig.painter.strand(eye, [0.7, 0.8, 0.7], char, { shadow: false });
          }
          rig.painter.oval(rig.at([x, y + 7.6, z + 12]), 2, 1.5, 0, char);
          return;
        }
        const [mx, my] = rig.at([x, y + 10.6, z + 11.6]);
        rig.painter.oval([mx, my], 3, 3, 0, trim, {
          cut: (u, v) => Math.hypot(u - 0.45, v + 0.3) < 0.72,
        });
      },
      { extra: 12 },
    );
    for (const side of ears ? [1, -1] : []) {
      const root = [x + side * 8, y + 11.6, z - 0.6];
      rig.add(
        root,
        () => {
          const tip = [root[0] + side * 3.4, root[1] + 10.4, root[2] - 0.6];
          rig.painter.strand([rig.at(root), rig.at(tip)], [5.2, 0.5], cloth);
          if (rig.fy <= -0.2) return;
          const inside = [root[0] + side * 0.6, root[1] + 1.6, root[2] + 1.6];
          rig.painter.strand([rig.at(inside), rig.at(tip)], [2.6, 0.3], inner, { shadow: false });
        },
        { extra: 12.4 },
      );
    }
  };
/** With the ears of a cat, and a sickle moon on the brow. */
export const moonHood = hood({ cloth: night, trim: silver, inner: violet, ears: true });
/** Only the eyes are seen. */
export const eveningCowl = hood({ cloth: night, trim: violet, mask: plum });

/** A band of cloth with a knot at the back and one tooth in front. */
export function fangBand(rig) {
  const [x, y, z] = rig.joints.head;
  const { wind = 0 } = rig.pose;
  const band = [
    [y + 9, 12.6, 12.2, z - 0.4, x],
    [y + 5.4, 13.8, 13.4, z, x],
  ];
  const knot = [x, y + 6, z - 13];
  rig.add(
    knot,
    () => {
      for (const [side, long] of [
        [1, 13],
        [-1, 10],
      ]) {
        const end = [x + side * 5, knot[1] - long * (1 - wind * 0.5), knot[2] - 3 - wind * 9];
        const middle = [x + side * 4, knot[1] - 3, knot[2] - 3 - wind * 3];
        rig.painter.strand(
          [knot, middle, end].map((p) => rig.at(p)),
          [1.6, 2.4, 1.4],
          scarlet,
        );
      }
      rig.ball(knot, 2.4, 2.2, scarlet);
    },
    { extra: 12, layer: 'auto' },
  );
  rig.add(
    [0, 0, 0],
    () => {
      rig.wrap(band, scarlet, { folds: (a, h) => Math.sin(a * 9 + h) * 0.16 });
      if (rig.fy <= -0.2) return;
      const [px, py] = rig.at([x, y + 7, z + 13.2]);
      rig.painter.oval([px, py - 0.6], 2.6, 2.2, 0, gold);
      rig.painter.strand(
        [
          [px, py],
          [px + 0.6, py + 5],
        ],
        [2, 0.3],
        snow,
      );
    },
    { extra: 12 },
  );
}

/** White and long, for the hours before the morning. */
export function vigilVeil(rig) {
  const [x, y, z] = rig.joints.head;
  const { wind = 0 } = rig.pose;
  const levels = [
    [y + 13.2, 3, 3, z - 1, x],
    [y + 11.4, 8.6, 8.2, z - 1, x],
    [y + 6, 13.2, 12.8, z - 0.8, x],
    [y - 2, 14, 13.4, z - 1.4, x],
    [y - 13, 12.6, 11.4, z - 3.4 - wind * 3, x],
    [y - 25 + wind * 4, 13.4, 9.4, z - 5.4 - wind * 9, x],
  ];
  const end = levels[5][0];
  // Free around the face, and over the shoulders it only hangs behind
  const edge = (h) => 0.98 + Math.max(0, y - 6 - h) * 0.045;
  const covers = (a, h) =>
    (h > y + 6.8 - Math.abs(a) * 1.5 || Math.abs(a) > edge(h)) && h > end + Math.cos(a * 6) * 0.8;
  const under = (a, h) => covers(a, h) && h < y + 2;
  const folds = (a, h) => Math.sin(a * 8) * 0.34 * Math.min(1, Math.max(0, (y + 5 - h) / 14));
  rig.add([0, 0, -1], () => rig.wrap(levels, lilac, { covers: under, folds, inside: true }), {
    layer: 'back',
    extra: -10,
  });
  rig.add(
    [0, 0, 0],
    () => {
      rig.wrap(levels, snow, { covers, folds });
      rig.wrap(levels, gold, {
        covers: (a, h) =>
          covers(a, h) &&
          (!covers(a - Math.sign(a) * 0.13, h) ||
            h < end + 2.4 ||
            (!covers(a, h - 1.6) && Math.abs(a) < 1.02)),
        shadow: false,
      });
      if (rig.fy <= -0.2) return;
      const sun = [x, y + 8.6, z + 12];
      rig.ball(sun, 2.4, 2.4, gold);
      rig.ball(sun, 1.3, 1.3, amber, { shadow: false });
    },
    { extra: 12 },
  );
}

/** Beads as big as cherries, from one shoulder to the other. */
export function beadString(rig) {
  const { chest } = rig.joints;
  const many = 14;
  for (let n = 0; n < many; n++) {
    const a = (n / many) * Math.PI * 2;
    const front = Math.cos(a);
    const place = [
      chest[0] + Math.sin(a) * 7.4,
      chest[1] + 5.4 - Math.max(0, front) ** 2 * 6.4,
      chest[2] + front * 6.6 + 0.6,
    ];
    rig.add(
      place,
      () => {
        const big = n === 0;
        rig.ball(place, big ? 2.4 : 1.6, big ? 2.4 : 1.6, big ? gold : jade);
        if (big) rig.ball(place, 1.2, 1.2, glow, { shadow: false });
      },
      { extra: 7.4 },
    );
  }
}

/** A thin band, one star on the brow, and a ring of light that floats behind the head. */
export function cometCirclet(rig) {
  const [x, y, z] = rig.joints.head;
  const middle = [x, y + 3, z - 9];
  rig.add(
    middle,
    () => {
      const at = rig.at(middle);
      const wide = Math.max(3, Math.abs(rig.fy) * 17.5);
      rig.painter.oval(at, wide, 17.5, 0, gold, {
        cut: (u, v) => Math.hypot(u * (wide / (wide - 2.2)), v * 1.13) < 1,
      });
      for (let n = 0; n < 7; n++) {
        const a = Math.PI + (n / 6) * Math.PI;
        const far = n % 2 ? 1 : 1.05;
        const spot = [at[0] + Math.cos(a) * wide * far, at[1] + Math.sin(a) * 17.5 * far];
        rig.painter.oval(spot, n % 2 ? 1.7 : 2.6, n % 2 ? 1.7 : 2.6, 0, n % 2 ? cosmos : amber);
      }
    },
    { extra: rig.fy < 0 ? 14 : -20, layer: rig.fy < -0.1 ? 'front' : 'back' },
  );
  rig.add(
    [0, 0, 0],
    () => {
      rig.wrap(
        [
          [y + 8, 11.8, 11.4, z - 0.3, x],
          [y + 5.8, 12.6, 12.2, z, x],
        ],
        gold,
      );
      if (rig.fy <= -0.2) return;
      const [px, py] = rig.at([x, y + 8, z + 12.4]);
      const star = Array.from({ length: 10 }, (_, n) => {
        const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
        const far = n % 2 ? 2 : 4.4;
        return [px + Math.cos(a) * far, py + Math.sin(a) * far];
      });
      rig.painter.shape(star, amber, { bevel: 1.8 });
    },
    { extra: 12 },
  );
}
/** The hood of somebody who has a fox for a friend. */
export const foxHood = hood({ cloth: russet, trim: snow, inner: snow, ears: true, sleeps: true });
/** A flat hat like the water after a stone has fallen in: ring in ring, and a drop that jumps up. */
export function rippleHat(rig) {
  const [x, y, z] = rig.joints.head;
  rig.add(
    [0, 0, 0],
    () => {
      const { painter } = rig;
      const [mx, my] = rig.at([x, y + 9.4, z - 0.6]);
      painter.oval([mx, my + 1.2], 18.4, 7, 0, gold);
      for (const [wide, high, up, mat] of [
        [18.4, 6.8, 0, lagoon],
        [14.4, 5.3, 1.6, mint],
        [13.2, 4.8, 2, lagoon],
        [9.2, 3.5, 4, mint],
        [8, 3, 4.4, lagoon],
        [4, 1.7, 6.2, mint],
      ])
        painter.oval([mx, my - up], wide, high, 0, mat, { shadow: false, flat: 0.5 });
      // Three pearls of light run around the edge
      for (const a of [0.5, 2.6, 4.7]) {
        const pearl = rig.at([x + Math.sin(a) * 15.6, y + 9.6, z - 0.6 + Math.cos(a) * 13]);
        painter.oval(pearl, 1.5, 1.5, 0, glow, { shadow: false });
      }
      painter.strand(
        [
          [mx, my - 6.6],
          [mx, my - 11],
        ],
        [1.6, 0.8],
        glow,
      );
      painter.oval([mx, my - 14.4], 2.9, 3.1, 0, glow);
    },
    { extra: 13 },
  );
}
