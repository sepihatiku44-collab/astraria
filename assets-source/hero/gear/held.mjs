// What is held: weapons in the right hand, shields on the left arm.
import {
  amber,
  blade,
  char,
  coral,
  cosmos,
  cream,
  darkLeather,
  dusk,
  glow,
  gold,
  jade,
  lagoon,
  leather,
  linen,
  magma,
  mint,
  moonlight,
  navy,
  honey,
  night,
  scarlet,
  silver,
  snow,
  steel,
  teal,
  violet,
  wood,
} from '../materials.mjs';

/** A point from the hand along the weapon. */
function along({ hand, aim, rise }, far) {
  return [
    hand[0] + Math.sin(aim) * Math.cos(rise) * far,
    hand[1] + Math.sin(rise) * far,
    hand[2] + Math.cos(aim) * Math.cos(rise) * far,
  ];
}
/** Flat places around the line of a weapon as it is seen: [how far along, how far to the side]. */
function outline(rig, points, right = rig.pose.right) {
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
  ({ length, wide, guard, grip, mat, gem, rune, wings, teeth }) =>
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
          for (const far of teeth ? [9, 16, 23] : []) {
            for (const side of [1, -1])
              painter.shape(
                outline(rig, [
                  [far - 3, side * wide * 0.8],
                  [far + 3.6, side * (wide + 3)],
                  [far + 3, side * wide * 0.8],
                ]),
                mat,
                { bevel: 1 },
              );
          }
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
          for (const side of wings ? [1, -1] : []) {
            for (const [out, up] of [
              [guard + 4, 9],
              [guard + 3, 5],
            ]) {
              const feather = outline(rig, [
                [3, side * 1.4],
                [4, side * guard],
                [3.4 + up, side * out],
              ]);
              painter.strand(feather, [1.6, 1.8, 0.4], wings);
            }
          }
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
export const dawnquill = sword({
  ...{ length: 34, wide: 2.5, guard: 4, grip: 5, mat: blade, gem: amber, rune: amber, wings: snow },
});
export const emberfang = sword({
  ...{
    length: 34,
    wide: 3.6,
    guard: 6.4,
    grip: 6,
    mat: char,
    gem: magma,
    rune: magma,
    teeth: true,
  },
});

/** The left hand holds a blade like the right one, unless its pose says how. */
const leftOf = ({ left }) => ({ hand: left.hand, aim: left.aim ?? -0.5, rise: left.rise ?? -0.5 });

/**
 * One edge, and it bends. curve: how far the point leaves the line. notch: a tooth on the back.
 * shoulder: too long to hang down, so it lies on the shoulder while nobody fights.
 */
const curved =
  ({ length, wide, curve, guard, grip, mat, back, gem, left, shoulder, notch, hilt = gold }) =>
  (rig) => {
    const held = { ...(left ? leftOf(rig.pose) : rig.pose.right) };
    if (shoulder && held.rise < -0.3) Object.assign(held, { aim: 2.3, rise: 0.75 });
    rig.add(
      along(held, length * 0.4),
      () => {
        const { painter } = rig;
        rig.limb(along(held, -grip), along(held, 3), 1.3, 1.3, darkLeather);
        rig.ball(along(held, -grip), 1.8, 1.8, hilt);
        const side = left ? -1 : 1;
        // From the grip to the point along the edge, and back along the other side
        const steps = [0, 0.25, 0.5, 0.75, 1];
        const bend = (t) => curve * t * t;
        const at = (t, off) => [3 + t * (length - 3), side * (bend(t) + off)];
        const thick = (t) => wide * (t > 0.7 ? 1 - (t - 0.7) * 2.9 : 1);
        const edge = outline(
          rig,
          [
            ...steps.map((t) => at(t, -thick(t))),
            ...[...steps].reverse().map((t) => at(t, thick(t))),
          ],
          held,
        );
        if (edge) {
          if (notch)
            painter.shape(
              outline(rig, [at(0.3, wide * 0.6), at(0.52, wide + 3.4), at(0.6, wide * 0.6)], held),
              back,
              { bevel: 1 },
            );
          painter.shape(edge, mat, { bevel: wide });
          if (back)
            painter.strand(
              outline(rig, [at(0, wide * 0.5), at(0.4, wide * 0.5), at(0.72, wide * 0.4)], held),
              [wide * 0.42, wide * 0.42, 0.4],
              back,
              { shadow: false },
            );
          const [p, q] = outline(
            rig,
            [
              [3, guard],
              [3, -guard],
            ],
            held,
          );
          painter.limb(p, q, 1.5, 1.5, hilt);
        }
        if (gem) rig.ball(along(held, 3), 1.7, 1.7, gem, { shadow: false });
      },
      { extra: 1.2, layer: 'auto' },
    );
  };
export const reedSaber = curved({
  ...{ length: 38, wide: 1.7, curve: 4.6, guard: 3, grip: 7, mat: blade, back: glow, gem: glow },
});
export const oathcleaver = curved({
  ...{ length: 45, wide: 4.6, curve: 0, guard: 8, grip: 9, mat: steel, back: scarlet },
  ...{ gem: amber, shoulder: true, notch: true },
});
const fang = { length: 20, wide: 2.6, curve: 5.4, guard: 3, grip: 3, mat: amber, back: scarlet };
export const rightFang = curved(fang);
export const leftFang = curved({ ...fang, left: true });
const dirk = { length: 17, wide: 1.6, curve: 1, guard: 3.2, grip: 3, mat: dusk, back: moonlight };
export const whisperDirk = curved({ ...dirk, hilt: silver });
export const echoDirk = curved({ ...dirk, hilt: silver, left: true });

/** A staff with a lantern of Lumen in a golden crescent. */
const staff =
  ({ stick, metal, light, moon }) =>
  (rig) => {
    const right = { ...rig.pose.right };
    // Held upright while standing
    if (right.rise < -0.3) Object.assign(right, { rise: 1.25, aim: 1.3 });
    rig.add(
      along(right, 6),
      () => {
        rig.limb(along(right, -14), along(right, 20), 1.3, 1.3, stick);
        rig.limb(along(right, 16), along(right, 18), 1.9, 1.9, metal);
        const center = rig.at(along(right, 25));
        rig.painter.oval(center, moon ? 8.4 : 6, moon ? 8.4 : 6, 0, metal, {
          cut: (u, v) =>
            moon
              ? Math.hypot(u - 0.42, v + 0.14) < 0.74
              : Math.hypot(u * 1.25, (v + 0.3) * 1.25) < 0.9,
        });
        rig.painter.oval([center[0] + (moon ? 2.6 : 0), center[1] - 0.8], 3, 3.4, 0, light);
      },
      { extra: 1.4, layer: 'auto' },
    );
  };
export const wellStaff = staff({ stick: wood, metal: gold, light: glow });
export const moonsickle = staff({ stick: night, metal: silver, light: moonlight, moon: true });

/** Like a staff, but only the stick. head draws what is at its tip. Held upright while standing. */
const wand = (rig, { from, to, thick, stick }, head) => {
  const right = { ...rig.pose.right };
  if (right.rise < -0.3) Object.assign(right, { rise: 1.25, aim: 1.3 });
  rig.add(
    along(right, 6),
    () => {
      rig.limb(along(right, from), along(right, to), thick, thick * 0.9, stick);
      rig.ball(along(right, from), thick + 0.5, thick + 0.5, gold);
      head(rig.at(along(right, to + 3)), right);
    },
    { extra: 1.4, layer: 'auto' },
  );
};
/** A white flower with a warm light in it. */
export const lilyStaff = (rig) =>
  wand(rig, { from: -14, to: 19, thick: 1.2, stick: cream }, ([x, y], right) => {
    const { painter } = rig;
    rig.limb(along(right, 16), along(right, 18), 1.8, 1.8, gold);
    for (const [dx, dy, wide] of [
      [-7.4, -4, 2.6],
      [7.4, -4, 2.6],
      [-4.4, -8.6, 2.8],
      [4.4, -8.6, 2.8],
      [0, -10, 3],
    ])
      painter.strand(
        [
          [x, y + 3],
          [x + dx * 0.7, y + dy * 0.45],
          [x + dx, y + dy],
        ],
        [1.4, wide, 0.4],
        Math.abs(dx) > 5 ? coral : snow,
      );
    painter.oval([x, y - 2.4], 2.4, 2.8, 0, amber, { shadow: false });
  });
/** A short rod with a star that cannot sit still. */
export const sparkRod = (rig) =>
  wand(rig, { from: -5, to: 13, thick: 1.2, stick: wood }, ([x, y], right) => {
    rig.limb(along(right, 10.5), along(right, 12.5), 1.7, 1.7, gold);
    const star = Array.from({ length: 10 }, (_, n) => {
      const a = (n / 10) * Math.PI * 2 - Math.PI / 2;
      const far = n % 2 ? 2.7 : 6;
      return [x + Math.cos(a) * far, y - 1 + Math.sin(a) * far];
    });
    rig.painter.shape(star, amber, { bevel: 2.4 });
    rig.painter.oval([x, y - 1], 1.7, 1.7, 0, magma, { shadow: false });
  });

/** The string follows the left hand while it is drawn: pose.string says how far, 0 to 1. */
const bow =
  ({ stave, grip, tip }) =>
  (rig) => {
    const { left, string = 0, arrow } = rig.pose;
    const right = { ...rig.pose.right };
    if (right.rise < -0.3) Object.assign(right, { rise: 1.2, aim: 0.5 });
    const { hand, aim, rise } = right;
    const back = [-Math.sin(aim) * Math.sin(rise), Math.cos(rise), -Math.cos(aim) * Math.sin(rise)];
    // Held a little slanted while it is drawn, so it is also seen from the front
    const slant = arrow === undefined ? 0 : 0.42;
    const place = (up, behind) =>
      along(right, up).map((v, i) => v + back[i] * behind + (i === 0 ? up * slant : 0));
    const bend = 1 + string * 0.5;
    const nock = place(0, 5 * bend).map((v, i) => v + (left.hand[i] - v) * string);
    rig.add(
      hand,
      () => {
        const { painter } = rig;
        for (const end of [18, -18])
          rig.limb(place(end, 5.4 * bend), nock, 0.45, 0.45, linen, { shadow: false });
        if (arrow) {
          const front = place(1, -4);
          rig.limb(nock, front, 0.7, 0.7, wood, { shadow: false });
          rig.ball(front, 1.5, 1.5, steel, { shadow: false });
          rig.ball(nock, 1.3, 1.3, coral, { shadow: false });
        }
        const curve = [
          [20.5, 3],
          [18, 5.4 * bend],
          [11, 2.6 * bend],
          [3, 0],
          [-3, 0],
          [-11, 2.6 * bend],
          [-18, 5.4 * bend],
          [-20.5, 3],
        ].map(([up, behind]) => rig.at(place(up, behind)));
        painter.strand(curve, [0.9, 1.4, 1.9, 2.1, 2.1, 1.9, 1.4, 0.9], stave);
        rig.limb(place(2.6, 0), place(-2.6, 0), 1.9, 1.9, grip, { shadow: false });
        for (const end of [20.5, -20.5]) rig.ball(place(end, 3), 1.2, 1.2, tip);
      },
      { extra: 1.4, layer: 'auto' },
    );
  };
export const willowBow = bow({ stave: mint, grip: leather, tip: gold });

/** Arrows on the back, over the left shoulder. */
export const featherQuiver = (rig) => {
  const { chest } = rig.joints;
  const [low, high] = [
    [1.6, chest[1] - 7, chest[2] - 6.6],
    [-4.6, chest[1] + 6.4, chest[2] - 6.2],
  ];
  rig.add(
    [-2, 30, chest[2] - 7],
    () => {
      for (const [x, y, mat] of [
        [-3.4, 5, snow],
        [0.4, 6, teal],
        [-0.8, 3.6, coral],
      ]) {
        const tip = [high[0] + x - 1.4, high[1] + y, high[2]];
        rig.limb(high, tip, 0.6, 0.6, wood, { shadow: false });
        rig.limb([tip[0] + 0.6, tip[1] - 2, tip[2]], tip, 1.7, 1, mat);
      }
      rig.limb(low, high, 2.7, 3.3, leather);
      rig.limb([-4, high[1] - 1.4, high[2]], high, 3.5, 3.5, gold, { shadow: false });
      rig.ball(low, 2.6, 2.4, darkLeather, { shadow: false });
    },
    { extra: 0, layer: 'auto' },
  );
};
/** It floats open above the left hand. */
export const pocketGrimoire = (rig) => {
  const { hand } = rig.pose.left;
  const place = [hand[0] - 2, hand[1] + 5, hand[2] + 3];
  rig.add(
    place,
    () => {
      const [x, y] = rig.at(place);
      const { painter } = rig;
      const half = (side, wide, high, down) => [
        [x, y - high + down],
        [x + side * wide, y - high - 1.4 + down],
        [x + side * wide, y + high - 1.4 + down],
        [x, y + high + down],
      ];
      for (const side of [1, -1]) painter.shape(half(side, 7, 4.8, 0.8), violet, { bevel: 1.4 });
      for (const side of [1, -1])
        painter.shape(half(side, 5.8, 3.8, 0), snow, { bevel: 1, shadow: false });
      for (const [side, down] of [
        [1, -1.4],
        [1, 0.8],
        [-1, -1.4],
        [-1, 0.8],
      ])
        painter.limb(
          [x + side * 1.6, y + down - 0.5],
          [x + side * 4.4, y + down - 1.1],
          0.5,
          0.5,
          side > 0 ? navy : amber,
          { shadow: false },
        );
    },
    { extra: 2.4, layer: 'auto' },
  );
};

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
const roundShield =
  ({ size, field, back, metal, gem }) =>
  (rig) =>
    shield(rig, {
      ...{ wide: size, high: size + 0.4 },
      draw([x, y], wide, high, front) {
        const { painter } = rig;
        painter.oval([x, y], wide + 0.9, high + 0.9, 0, metal);
        painter.oval([x, y], wide, high, 0, front ? field : back, { shadow: false });
        if (!front || wide < 3) return;
        // Eight rays around a golden sun
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const ray = (far) => [x + Math.cos(a) * wide * far, y + Math.sin(a) * high * far];
          painter.limb(ray(0.3), ray(0.78), 0.9, 0.5, metal, { shadow: false });
        }
        painter.oval([x, y], wide * 0.4, high * 0.4, 0, metal);
        if (gem) painter.oval([x, y], wide * 0.24, high * 0.24, 0, gem, { shadow: false });
      },
    });
export const sunBuckler = roundShield({ size: 7, field: teal, back: leather, metal: gold });
export const dawnMirror = roundShield({
  ...{ size: 9.4, field: snow, back: coral, metal: gold, gem: amber },
});
export const moonDisc = roundShield({
  ...{ size: 8.6, field: night, back: violet, metal: silver, gem: moonlight },
});
const kiteShield =
  ({ metal, field, back, sign, gem }) =>
  (rig) =>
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
        painter.shape(kite(wide + 1.2, high + 1.2), front ? metal : sign, { bevel: 2 });
        painter.shape(kite(wide - 0.6, high - 0.8), front ? field : back, {
          bevel: 3,
          shadow: false,
        });
        if (!front || wide < 3.4) return;
        painter.limb([x, y - high * 0.8], [x, y + high * 0.76], 0.8, 0.6, sign, { shadow: false });
        painter.strand(
          [
            [x - wide * 0.7, y - 1],
            [x - wide * 0.3, y - 4],
            [x, y - 1],
            [x + wide * 0.35, y + 1.6],
            [x + wide * 0.75, y - 2],
          ],
          [0.8, 0.9, 0.8],
          sign,
          { shadow: false },
        );
        painter.oval([x, y - 1], wide * 0.34, 3, 0, sign);
        painter.oval([x, y - 1], wide * 0.2, 1.8, 0, gem, { shadow: false });
      },
    });
export const tideShield = kiteShield({
  ...{ metal: steel, field: navy, back: darkLeather, sign: gold, gem: glow },
});
export const emberWard = kiteShield({
  ...{ metal: char, field: scarlet, back: darkLeather, sign: gold, gem: magma },
});

/** Cloth around both hands, and a drop of jade on the back of each. */
export const riverWraps = (rig) => {
  for (const { elbow, hand } of rig.joints.arms) {
    const at = (t) => elbow.map((v, i) => v + (hand[i] - v) * t);
    rig.add(
      hand,
      () => {
        rig.limb(at(0.4), at(0.95), 2.3, 2.3, cream);
        for (const t of [0.5, 0.74])
          rig.limb(at(t), at(t + 0.06), 2.5, 2.5, jade, { shadow: false });
        rig.ball(hand, 3.1, 3, cream);
        rig.ball([hand[0], hand[1] + 0.6, hand[2] + 1.4], 1.7, 1.5, jade, { shadow: false });
      },
      { extra: 1.6, layer: 'auto' },
    );
  }
};
/** A small sun in two rings, and one planet that is always on its way. */
export const orreryStaff = (rig) =>
  wand(rig, { from: -15, to: 18, thick: 1.3, stick: night }, ([x, y], right) => {
    const { painter } = rig;
    rig.limb(along(right, 15), along(right, 17.5), 2, 2, gold);
    const middle = [x, y - 5];
    painter.oval(middle, 8.6, 8.6, 0, gold, { cut: (u, v) => Math.hypot(u, v) < 0.8 });
    painter.oval(middle, 10.6, 3.6, -24, silver, {
      cut: (u, v) => Math.hypot(u, v * 0.9) < 0.76,
      shadow: false,
    });
    painter.oval(middle, 3.6, 3.6, 0, amber, { shadow: false });
    painter.oval([x + 9.4, y - 9], 2.3, 2.3, 0, cosmos);
  });
/** It floats over the open left hand. */
export const littleMoon = (rig) => {
  const { hand } = rig.pose.left;
  const place = [hand[0] - 1.5, hand[1] + 9, hand[2] + 3];
  rig.add(
    place,
    () => {
      const at = rig.at(place);
      rig.painter.oval(at, 8, 2.7, 18, gold, { cut: (u, v) => Math.hypot(u, v) < 0.7 });
      rig.painter.oval(at, 4.4, 4.4, 0, cosmos, { shadow: false });
      rig.painter.oval([at[0] - 1.2, at[1] - 1.2], 1.5, 1.4, 0, snow, { shadow: false });
      // The near half of the ring goes before it
      rig.painter.oval(at, 8, 2.7, 18, gold, {
        cut: (u, v) => Math.hypot(u, v) < 0.7 || v < 0.1,
        shadow: false,
      });
    },
    { extra: 2.6, layer: 'auto' },
  );
};
/** A shepherd's staff that carries a lantern. */
export const lanternCrozier = (rig) =>
  wand(rig, { from: -15, to: 18, thick: 1.3, stick: snow }, ([x, y], right) => {
    const { painter } = rig;
    rig.limb(along(right, 15), along(right, 17.5), 2, 2, gold);
    const side = rig.at(right.hand)[0] > 0 ? 1 : -1;
    const hook = [
      [0, 3],
      [-1, -7],
      [4, -13],
      [10, -10],
      [10, -5.4],
    ].map(([dx, dy]) => [x + side * dx, y + dy]);
    painter.strand(hook, [1.7, 2, 2, 1.7, 1], gold);
    const [lx, ly] = [x + side * 10, y + 0.6];
    painter.oval([lx, ly], 4.6, 5.4, 0, gold);
    painter.oval([lx, ly + 0.2], 3.4, 4.1, 0, amber, { shadow: false });
    painter.oval([lx, ly + 0.8], 1.4, 2, 0, snow, { shadow: false, light: () => 0.4 });
    painter.limb([lx - 3.4, ly - 4.6], [lx + 3.4, ly - 4.6], 1.1, 1.1, gold, { shadow: false });
  });
/** A ladle for a well: the bowl is as big as a head, and water stands higher than its rim. */
export const dipperStaff = (rig) =>
  wand(rig, { from: -15, to: 18, thick: 1.3, stick: wood }, ([x, y], right) => {
    const { painter } = rig;
    rig.limb(along(right, 14.5), along(right, 17), 2, 2, gold);
    // A ring of silver holds the bowl
    painter.oval([x, y - 4], 8.6, 8.6, 0, gold, {
      cut: (u, v) => Math.hypot(u, v) < 0.76 || v < -0.4,
    });
    painter.shape(
      [
        [x - 6.6, y - 6],
        [x + 6.6, y - 6],
        [x + 4.6, y + 0.6],
        [x - 4.6, y + 0.6],
      ],
      lagoon,
      { bevel: 3 },
    );
    painter.oval([x, y - 6.2], 7, 2.6, 0, gold);
    painter.oval([x, y - 6.8], 5.4, 2, 0, glow, { shadow: false });
    // One drop never falls back
    painter.strand(
      [
        [x + 0.8, y - 17],
        [x, y - 12.4],
      ],
      [0.4, 2.6],
      glow,
    );
  });
/** A fork of hazel with a band of moss, and an acorn in it. */
export const acornSling = (rig) =>
  wand(rig, { from: -4, to: 7, thick: 1.6, stick: wood }, ([x, y]) => {
    const { painter } = rig;
    for (const side of [1, -1])
      painter.strand(
        [
          [x, y + 3],
          [x + side * 6, y - 1],
          [x + side * 6.4, y - 9],
        ],
        [1.8, 1.9, 1.5],
        wood,
      );
    painter.strand(
      [
        [x - 6.4, y - 7.4],
        [x, y - 4.4],
        [x + 6.4, y - 7.4],
      ],
      [0.9, 1.3, 0.9],
      jade,
    );
    for (const side of [1, -1]) painter.oval([x + side * 6.4, y - 9.4], 1.9, 1.9, 0, gold);
    painter.oval([x, y - 5.4], 3, 3.8, 0, honey);
    painter.oval([x, y - 8], 3.6, 2.2, 0, leather);
    painter.limb([x, y - 10], [x + 0.6, y - 12], 0.8, 0.6, leather);
  });
