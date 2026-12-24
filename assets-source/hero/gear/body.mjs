// What is worn on the body: the Squire's tunic, the plate of the Tidewardens, and a festive robe.
import {
  cream,
  fur,
  gold,
  leather,
  darkLeather,
  linen,
  navy,
  plum,
  steel,
  teal,
  violet,
  glow,
} from '../materials.mjs';
import { between } from '../rig.mjs';

const plus = (a, b) => a.map((v, i) => v + b[i]);

/** Levels of cloth on the upper body, a little wider than the body itself. more = how thick. */
export function torso(rig, more = 1) {
  const { hip, chest, neck } = rig.joints;
  const up = hip[1] - 18.5;
  return [
    [38.2 + up, 3.4 + more * 0.4, 3 + more * 0.4, neck[2], neck[0]],
    [36 + up, 6.6 + more, 4.2 + more, chest[2], chest[0]],
    [30.5 + up, 6.2 + more, 4.6 + more, chest[2], chest[0]],
    [24 + up, 5 + more, 3.8 + more, chest[2] * 0.4],
    [18.5 + up, 6.2 + more, 4.6 + more],
  ];
}

export function trousers(rig, mat, wide = 1, end = 0.5) {
  for (const { hip, knee, ankle } of rig.joints.legs) {
    rig.add(
      ankle,
      () => {
        rig.limb(hip, knee, 4.1 + wide * 0.4, 3.4 + wide * 0.7, mat);
        rig.limb(knee, between(knee, ankle, end), 3.4 + wide * 0.7, 2.8 + wide, mat);
      },
      { extra: -1.9 },
    );
  }
}

/** Long sleeves. cuff: material at the wrist. */
export function sleeves(rig, mat, { width = 0.8, end = 0.72, cuff, bell = 0 } = {}) {
  for (const { shoulder, elbow, hand } of rig.joints.arms) {
    const wrist = between(elbow, hand, end);
    rig.add(
      between(shoulder, hand, 0.75),
      () => {
        rig.limb(shoulder, elbow, 2.8 + width, 2.3 + width, mat);
        rig.limb(elbow, wrist, 2.3 + width, 2.1 + width + bell, mat);
        if (cuff)
          rig.limb(between(elbow, wrist, 0.96), wrist, 2 + width + bell, 2 + width + bell, cuff);
      },
      { extra: 0.3 },
    );
  }
}

/** Cloth from the waist down. wind makes it fly back. */
export function skirt(rig, mat, { from = 25, to, wide, covers, folds = 0.35, lining, trim }) {
  const { hip } = rig.joints;
  const { wind = 0, stride = 0 } = rig.pose;
  const up = hip[1] - 18.5;
  const back = -wind * 2.6;
  const spread = Math.abs(stride) * 0.16;
  const levels = [
    [from + up, 6, 4.8],
    [18.5 + up, 7.6, 6, 0],
    [to + up * 0.6 + wind * 1.2, wide + wind, wide * 0.78 + spread + wind, back],
  ];
  const fold = (a, y) => Math.sin(a * 9 + 0.6) * folds * Math.min(1, (24 - y) / 10);
  if (lining) {
    rig.add([0, 0, 0], () => rig.wrap(levels, lining, { covers, inside: true }), {
      layer: 'back',
      extra: -20,
    });
  }
  rig.add(
    [0, 14, 0],
    () => {
      const cloth = rig.wrap(levels, mat, { covers, folds: fold });
      if (trim) {
        const end = levels[2][0];
        rig.wrap(levels, trim, {
          covers: (a, y) =>
            covers(a, y) && (y < end + 1.7 || !covers(a - 0.13, y) || !covers(a + 0.13, y)),
          shadow: false,
        });
      }
      return cloth;
    },
    { extra: 5 },
  );
}

export function belt(rig, mat, y = 23.4, buckle = gold) {
  const up = rig.joints.hip[1] - 18.5;
  rig.add(
    [0, y, 0],
    () => {
      rig.wrap(
        [
          [y + 1.3 + up, 6.6, 5.4],
          [y - 1.3 + up, 6.9, 5.6],
        ],
        mat,
      );
      if (rig.fy > -0.2) rig.ball([0, y - 0.4 + up, 6.2], 1.7, 1.6, buckle, { shadow: false });
    },
    { extra: 5.6 },
  );
}

/** The Squire: a cream tunic with a teal hood, a strap over the chest and pouches on the belt. */
export function squireTunic(rig) {
  const { hip, chest, neck } = rig.joints;
  const up = hip[1] - 18.5;
  trousers(rig, plum, 1.4, 0.42);
  rig.add(
    [0, 25, 0],
    () => {
      const levels = torso(rig, 1);
      rig.wrap(levels, cream, { folds: (a, y) => Math.sin(a * 5 + y * 0.5) * 0.12 });
      // A strap from the shoulder to the hip
      rig.wrap(levels, leather, {
        covers: (a, y) => Math.abs(y - up - 30.4 - a * 5.2) < 1.2 && Math.abs(a) < 2.4,
      });
      // The seam in front
      rig.wrap(levels, teal, {
        covers: (a, y) => Math.abs(a) < 0.16 && y < 33 + up,
        shadow: false,
      });
    },
    { extra: 0.2 },
  );
  sleeves(rig, cream, { width: 0.9, end: 0.5, cuff: teal });
  skirt(rig, cream, {
    ...{ to: 13.2, wide: 8.4, folds: 0.3, trim: teal },
    covers: (a, y) => Math.abs(a) > 0.1 || y > 21,
  });
  belt(rig, leather);
  for (const a of [1.05, -1.25]) {
    const place = [Math.sin(a) * 7.6, 20.4 + up, Math.cos(a) * 6.6];
    rig.add(
      place,
      () => {
        rig.ball(place, 2.3, 2.5, leather);
        rig.ball([place[0], place[1] + 1.3, place[2]], 2.2, 1.1, darkLeather, { shadow: false });
      },
      { extra: 6 },
    );
  }
  // The hood lies around the shoulders
  rig.add(
    [0, 36, 0],
    () => {
      rig.wrap(
        [
          [40.4 + up, 4.6, 4.4, neck[2], neck[0]],
          [38 + up, 7.4, 6, neck[2] * 0.9, neck[0]],
          [34.6 + up, 8.4, 6.4, chest[2], chest[0]],
        ],
        teal,
        {
          covers: (a, y) => y > 34.6 + up + 1.6 * Math.abs(Math.sin(a * 1.5 + 0.8)),
          folds: (a) => Math.sin(a * 6) * 0.22,
        },
      );
      if (rig.fy > -0.2) {
        const pin = [0, 36 + up, chest[2] + 6.4];
        rig.ball(pin, 1.7, 1.7, gold);
        rig.ball(pin, 0.8, 0.8, glow, { shadow: false });
      }
    },
    { extra: 6 },
  );
}

/** The Tidewardens guard the sea wall: plates over a navy coat, with a drop of Lumen on the cloth. */
export function tidewardenPlate(rig) {
  const { hip, chest, arms, legs } = rig.joints;
  const up = hip[1] - 18.5;
  trousers(rig, navy, 1, 0.5);
  sleeves(rig, navy, { width: 0.9, end: 0.7 });
  // Plates on the thighs
  for (const { hip: top, knee, ankle } of legs) {
    rig.add(
      ankle,
      () =>
        rig.limb(
          plus(between(top, knee, 0.35), [Math.sign(top[0]) * 0.8, 0, 1]),
          plus(between(top, knee, 0.95), [0, 0, 1]),
          3.6,
          3.2,
          steel,
        ),
      { extra: -1.7 },
    );
  }
  skirt(rig, navy, {
    ...{ to: 9, wide: 9.4, trim: gold, folds: 0.3 },
    lining: plum,
    covers: (a) => Math.abs(a) > 0.85,
  });
  rig.add(
    [0, 25, 0],
    () => {
      const levels = torso(rig, 1.5);
      rig.wrap(levels, steel, {
        covers: (a, y) => y > 24.5 + up,
        light: (a, y) =>
          -0.2 * Math.exp(-((a / 0.1) ** 2)) -
          0.16 * Math.exp(-(((y - up - 29.5 + Math.abs(a) * 2) / 0.7) ** 2)),
      });
      rig.wrap(levels, gold, {
        covers: (a, y) =>
          (y < 26 + up && y > 24.4 + up) ||
          Math.abs(y - up - 36.6) < 0.8 ||
          (Math.abs(Math.abs(a) - 0.7) < 0.09 && y < 35 + up && y > 26 + up),
        shadow: false,
      });
    },
    { extra: 0.2 },
  );
  // The cloth in front carries the drop
  const cloth = [
    [24.6 + up, 7, 5.9],
    [18.5 + up, 7.8, 6.6],
    [9.6 + up * 0.7, 8.6, 7.4 + Math.abs(rig.pose.stride ?? 0) * 0.3],
  ];
  rig.add(
    [0, 14, 6],
    () => {
      const front = (a, y) => Math.abs(a) < 0.5 - (y < 13 + up ? (13 + up - y) * 0.11 : 0);
      rig.wrap(cloth, teal, { covers: front });
      rig.wrap(cloth, gold, {
        covers: (a, y) => front(a, y) && !(front(a - 0.12, y - 0.9) && front(a + 0.12, y - 0.9)),
        shadow: false,
      });
      rig.wrap(cloth, glow, {
        covers: (a, y) =>
          Math.hypot(a * 8, (y - up - 17.4) * (y > 17.4 + up ? 0.6 : 1)) <
          1.7 - (y > 17.4 + up ? (y - up - 17.4) * 0.42 : 0),
        shadow: false,
      });
    },
    { extra: 3 },
  );
  belt(rig, darkLeather, 23.6);
  // Shoulder plates in two layers with a golden rim
  for (const [i, { shoulder, elbow }] of arms.entries()) {
    const side = i === 0 ? 1 : -1;
    const top = plus(shoulder, [side * 1.4, 1.2, 0]);
    const low = plus(between(shoulder, elbow, 0.55), [side * 1.1, 0, 0]);
    rig.add(
      top,
      () => {
        rig.ball(low, 4, 3, gold);
        rig.ball(plus(low, [0, 0.8, 0]), 3.9, 2.9, steel, { shadow: false });
        rig.ball(top, 5.2, 4.2, gold);
        rig.ball(plus(top, [0, 0.9, 0]), 5, 3.9, steel, { shadow: false });
        rig.ball(plus(top, [side * 1, 1.6, rig.fy * 2]), 1.2, 1.2, gold, { shadow: false });
      },
      { extra: 3 },
    );
  }
  rig.add(
    [0, 38, 0],
    () => {
      rig.wrap(
        [
          [40 + up, 4.4, 4, chest[2] * 1.2, chest[0]],
          [37 + up, 5.6, 4.8, chest[2], chest[0]],
        ],
        gold,
      );
      rig.wrap(
        [
          [40.2 + up, 4.6, 4.2, chest[2] * 1.2, chest[0]],
          [38 + up, 5.4, 4.7, chest[2], chest[0]],
        ],
        steel,
        { shadow: false },
      );
    },
    { extra: 4 },
  );
}

/** A festive robe for the night when the wells are lit. It goes over everything else. */
export function lanternRobe(rig) {
  const { hip, chest, neck } = rig.joints;
  const up = hip[1] - 18.5;
  trousers(rig, linen, 0.8, 0.8);
  const open = (y) => 0.16 + Math.max(0, 22 + up - y) * 0.035;
  skirt(rig, cream, {
    ...{ to: 4.6, wide: 11, trim: gold, folds: 0.34, lining: violet },
    covers: (a, y) => Math.abs(a) > open(y),
  });
  rig.add(
    [0, 25, 0],
    () => {
      const levels = torso(rig, 1.2);
      rig.wrap(levels, violet);
      rig.wrap(levels, cream, {
        covers: (a, y) => Math.abs(a) > 0.34 + Math.max(0, y - up - 27) * 0.06,
        folds: (a, y) => Math.sin(a * 5 + y * 0.4) * 0.14,
      });
      rig.wrap(levels, gold, {
        covers: (a, y) => Math.abs(Math.abs(a) - 0.34 - Math.max(0, y - up - 27) * 0.06) < 0.08,
        shadow: false,
      });
    },
    { extra: 0.2 },
  );
  sleeves(rig, cream, { width: 0.9, end: 0.4, bell: 0.7, cuff: gold });
  belt(rig, violet, 23.6);
  // A short cape over the shoulders with a soft edge
  rig.add(
    [0, 36, 0],
    () => {
      const levels = [
        [40.2 + up, 4.6, 4.4, neck[2], neck[0]],
        [37.4 + up, 8.2, 6.4, chest[2], chest[0]],
        [31 + up, 10.4, 7.6, chest[2], chest[0]],
      ];
      const covers = (a) => Math.abs(a) > 0.24;
      rig.wrap(levels, violet, { covers, folds: (a) => Math.sin(a * 7) * 0.24 });
      rig.wrap(levels, fur, { covers: (a, y) => covers(a) && y < 33 + up, shadow: false });
      rig.wrap(levels, gold, {
        covers: (a, y) => covers(a) && Math.abs(y - up - 34.6 - Math.sin(a * 6) * 0.8) < 0.55,
        shadow: false,
      });
      if (rig.fy > -0.2) {
        const gem = [0, 36.4 + up, chest[2] + 6.2];
        rig.ball(gem, 2, 2, gold);
        rig.ball(gem, 1.1, 1.1, glow, { shadow: false });
      }
    },
    { extra: 7 },
  );
}
