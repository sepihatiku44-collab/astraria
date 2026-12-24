// The figure itself: body, head and hair. Gear is in gear/.
import { rgb } from '../render/paint.mjs';
import { darkLeather, linen, plum, skin } from './materials.mjs';
import { between } from './rig.mjs';

/** Bare arms and legs in simple underclothes. */
export function body(rig) {
  const { legs, arms, hip, chest, neck } = rig.joints;
  for (const { hip: top, knee, ankle } of legs) {
    rig.add(
      ankle,
      () => {
        const toe = [ankle[0] * 1.12, ankle[1] - 1, ankle[2] + 3.4];
        rig.limb(top, knee, 3.7, 3, skin);
        rig.limb(knee, ankle, 2.9, 2.2, skin);
        rig.limb(ankle, toe, 2.4, 2.2, skin);
        rig.limb(top, between(top, knee, 0.7), 4.1, 4, plum);
      },
      { extra: -2 },
    );
  }
  rig.add([0, 25, 0], () => {
    rig.limb(neck, [neck[0], neck[1] + 5, neck[2]], 2.7, 2.5, skin);
    rig.wrap(
      [
        [37.6 + hip[1] - 18.5, 3, 2.6, neck[2], neck[0]],
        [35.4 + hip[1] - 18.5, 6.6, 4.2, chest[2], chest[0]],
        [30 + hip[1] - 18.5, 6, 4.4, chest[2], chest[0]],
        [24 + hip[1] - 18.5, 4.8, 3.6, chest[2] * 0.4],
        [21 + hip[1] - 18.5, 5.6, 4.2],
      ],
      linen,
    );
    rig.wrap(
      [
        [22.4 + hip[1] - 18.5, 5.6, 4.2],
        [16 + hip[1] - 18.5, 6.2, 4.6],
      ],
      plum,
    );
    rig.wrap(
      [
        [22.6 + hip[1] - 18.5, 5.8, 4.4],
        [21 + hip[1] - 18.5, 5.9, 4.5],
      ],
      darkLeather,
    );
  });
  for (const { shoulder, elbow, hand } of arms) {
    rig.add(between(shoulder, hand, 0.75), () => {
      rig.limb(shoulder, elbow, 2.6, 2.2, skin);
      rig.limb(elbow, hand, 2.2, 1.7, skin);
      rig.ball(hand, 2.3, 2.3, skin);
    });
  }
}

const RADIUS = [10.8, 10.4];

// The outer side of each eye is white. "mirror" turns the picture around for the other eye.
const EYES = {
  open: [
    ['llll', 'wdhd', 'wddd', 'widd', 'wiId', '.ll.'],
    ['lll', 'whd', 'wdd', 'wid', 'wIi', 'll.'],
    ['ll', 'hd', 'dd', 'id', 'Ii', '..'],
  ],
  closed: [
    ['....', '....', '....', 'l..l', '.ll.', '....'],
    ['...', '...', '...', 'l.l', '.l.', '...'],
    ['..', '..', '..', 'l.', '.l', '..'],
  ],
  happy: [
    ['....', '....', '.ll.', 'l..l', '....', '....'],
    ['...', '...', '.l.', 'l.l', '...', '...'],
    ['..', '..', '.l', 'l.', '..', '..'],
  ],
  fierce: [
    ['ll..', 'wlll', 'wdhd', 'widd', 'wiId', '.ll.'],
    ['l..', 'lll', 'whd', 'wid', 'wIi', 'll.'],
    ['..', 'll', 'hd', 'id', 'Ii', '..'],
  ],
  hurt: [
    ['....', 'll..', '..ll', '..ll', 'll..', '....'],
    ['...', 'l..', '.ll', '.ll', 'l..', '...'],
    ['..', 'l.', '.l', '.l', 'l.', '..'],
  ],
};
const MOUTHS = {
  smile: [
    ['m..m', '.mm.'],
    ['m.m', '.m.'],
    ['m.', '.m'],
  ],
  flat: [['.mm.'], ['mm.'], ['m.']],
  open: [
    ['mmmm', '.rr.'],
    ['mmm', '.r.'],
    ['mm', '.r'],
  ],
  shout: [
    ['.mm.', 'mrrm', '.mm.'],
    ['mm.', 'rrm', 'mm.'],
    ['mm', 'rm', 'm.'],
  ],
};
/** The faces to choose from. They differ while awake and calm: strong feelings look alike on all. */
export const FEATURES = {
  calm: { eyes: EYES.open, smile: MOUTHS.smile, brow: [['bbbb'], ['bbb'], ['bb']], browUp: 0.28 },
  // Big round eyes, freckles, and a wide smile
  lively: {
    eyes: [
      ['.ll.', 'lhhd', 'whdd', 'wddd', 'widd', 'wIId', '.ll.'],
      ['ll.', 'lhd', 'whd', 'wdd', 'wid', 'wIi', 'll.'],
      ['l.', 'hd', 'hd', 'dd', 'id', 'Ii', '..'],
    ],
    smile: [
      ['mmmm', 'mrrm', '.mm.'],
      ['mmm', 'mrm', '.m.'],
      ['mm', 'rm', 'm.'],
    ],
    ...{ brow: [['.bb.'], ['bb.'], ['b.']], browUp: 0.36, freckles: true },
  },
  // Long lashes and a small mouth
  gentle: {
    eyes: [
      ['l....', 'lllll', '.wdhd', '.wddd', '.wiId', '..ll.'],
      ['l...', 'llll', '.whd', '.wdd', '.wIi', '.ll.'],
      ['l..', 'lll', '.hd', '.dd', '.Ii', '...'],
    ],
    smile: [['.mm.'], ['mm.'], ['m.']],
    ...{ brow: [['.bbb', 'b...'], ['.bb', 'b..'], ['bb']], browUp: 0.3 },
  },
  // Narrow eyes, strong brows, and half a smile
  bold: {
    eyes: [
      ['....', 'llll', 'wdhd', 'wiId', '.ll.', '....'],
      ['...', 'lll', 'whd', 'wIi', 'll.', '...'],
      ['..', 'll', 'hd', 'Ii', '..', '..'],
    ],
    smile: [
      ['...m', 'mmm.'],
      ['..m', 'mm.'],
      ['.m', 'm.'],
    ],
    ...{ brow: [['bbb.', '.bbb'], ['bb.', '.bb'], ['bb']], browUp: 0.2 },
  },
};
const FACES = {
  smile: ['open', 'smile'],
  happy: ['happy', 'open'],
  blink: ['closed', 'smile'],
  talk: ['open', 'open'],
  fierce: ['fierce', 'flat'],
  shout: ['fierce', 'shout'],
  hurt: ['hurt', 'open'],
  faint: ['closed', 'flat'],
};

const TILT = 0.24;
const [COS, SIN] = [Math.cos(TILT), Math.sin(TILT)];

/** The head with its face. eyes, brow: "#rrggbb". features: one of FEATURES. */
export const head =
  ({ eyes, brow, features = FEATURES.calm }) =>
  (rig) => {
    const { head: center } = rig.joints;
    const { fx, fy, painter } = rig;
    for (const side of [1, -1]) {
      const ear = [center[0] + side * 10, center[1] - 1.6, center[2] - 1];
      rig.add(ear, () => rig.ball(ear, 2, 2.6, skin), { extra: side * fx > 0.5 ? 6 : -3 });
    }
    rig.add([0, 0, 0], () => {
      const [cx, cy] = rig.at(center);
      const face = rig.ball(center, ...RADIUS, skin, {
        flat: 0.7,
        light: (u, v) => 0.1 - v * 0.05,
      });
      if (fy < -0.5) return; // looks away
      const key = {
        l: rgb('#3a1c28'),
        d: rgb('#43283a'),
        h: rgb('#8a6c80'),
        w: rgb('#fff8f2'),
        i: rgb(eyes).map((c) => c * 0.62),
        I: rgb(eyes),
        b: rgb(brow),
        p: rgb('#f3a58c'),
        m: rgb('#a3564c'),
        r: rgb('#e07a78'),
      };
      const feature = (around, height, rows, mirror) => {
        const [x, z] = [Math.sin(around), Math.cos(around)];
        const flat = Math.sqrt(1 - height * height);
        const [side, toCamera] = rig.ground(x, z);
        if (toCamera < 0.16) return;
        const art = rows[toCamera > 0.8 ? 0 : toCamera > 0.5 ? 1 : 2];
        const px = cx + side * flat * RADIUS[0];
        const py = cy - (height * COS - toCamera * flat * SIN) * RADIUS[1];
        const lines = mirror && side > 0 ? art.map((row) => [...row].reverse().join('')) : art;
        painter.stamp(
          lines,
          Math.round(px - art[0].length / 2),
          Math.round(py - art.length / 2),
          key,
          { onlyOver: [face] },
        );
      };
      const [look, mouth] = FACES[rig.pose.expression ?? 'smile'];
      for (const side of [-1, 1]) {
        feature(side * 0.86, -0.46, [['ppp'], ['pp'], ['p']], false);
        if (features.freckles) feature(side * 0.8, -0.34, [['p.p'], ['p.'], ['p']], true);
        feature(side * 0.5, -0.16, look === 'open' ? features.eyes : EYES[look], true);
        const angry = look === 'fierce';
        const { brow: line, browUp } = angry ? FEATURES.calm : features;
        feature(side * 0.5, angry ? 0.2 : browUp, line, true);
      }
      feature(0, -0.62, mouth === 'smile' ? features.smile : MOUTHS[mouth], false);
    });
  };

/**
 * Hair lies over the head. colour, fringe(around) = how far down it comes, open = where the face ends
 * at the sides, tufts: [from, to, radius, top?][] around the middle of the head. capped: without the
 * tufts that a hat would press down. A tuft that is long hangs behind the body when it is on the far
 * side: [from, to, radius, top, long].
 */
export const hair =
  ({ colour, fringe, open, tufts, back = -0.72 }, capped = false) =>
  (rig) => {
    const { head: center } = rig.joints;
    const { fx, fy, painter } = rig;
    const [cx, cy] = rig.at(center);
    const [hx, hy] = capped
      ? [RADIUS[0] + 0.6, RADIUS[1] + 0.3]
      : [RADIUS[0] + 1.7, RADIUS[1] + 1.9];
    const top = [cx, cy - 0.8];
    rig.add(
      [0, 0, 0],
      () => {
        painter.part([top[0] - hx, top[1] - hy, top[0] + hx, top[1] + hy], colour, (x, y) => {
          const [u, v] = [(x - top[0]) / hx, (y - top[1]) / hy];
          if (u * u + v * v > 1) return null;
          const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
          const up = -v * COS + w * SIN;
          const toCamera = v * SIN + w * COS;
          const [px, pz] = [-fy * u + fx * toCamera, fx * u + fy * toCamera];
          const around = Math.atan2(px, pz);
          const wild = Math.sin(around * 7 + 1) * 0.08;
          if (Math.abs(around) < open ? up < fringe(around) : up < back + wild) return null;
          // Locks run down from the crown, and a band of light lies around the head
          const lock = Math.sin(around * 8 + Math.sin(up * 3.4) * 1.1) * (1 - Math.max(0, up) ** 4);
          const fine = Math.sin(around * 19 + up * 5) * 0.4;
          const band = Math.exp(-(((up - 0.56 - lock * 0.1) / 0.13) ** 2)) * 0.22;
          const low = up < 0 ? up * 0.16 : 0;
          return [u + lock * 0.24, v, w, lock * 0.06 + fine * 0.05 + band + low];
        });
      },
      { extra: 1 },
    );
    for (const [from, to, radius, onTop, long] of tufts) {
      if (capped && onTop) continue;
      const places = [from, to].map((place) => place.map((v, i) => v + center[i]));
      const middle = between(...places, 0.5);
      // Bends outwards
      const bend = middle.map((v, i) => center[i] + (v - center[i]) * (i === 1 ? 1 : 1.12));
      const place = between(from, to, 0.5);
      rig.add(
        place,
        () =>
          painter.strand(
            [rig.at(places[0]), rig.at([bend[0], bend[1] + 0.8, bend[2]]), rig.at(places[1])],
            [radius, radius * 0.86, 0.3],
            colour,
            // Fine lines run along each lock
            {
              shadow: radius < 2.6,
              light: (t, nx, ny) => 0.08 - t * 0.2 + Math.sin((nx - ny) * 5) * 0.08,
            },
          ),
        // Behind the body, if it hangs down on the side that is turned away
        { extra: 1.5, layer: long && rig.near(place) < -1 ? 'back' : 'front' },
      );
    }
  };
