// The chibi figure: about two heads tall, seen a little from above. Every part has a place around the
// body (x = its right hand side, y = up, z = the way it looks). Turning these places gives all eight
// directions from one description, already as flat pixel pictures. The game itself only shows sprites.
import { Painter, rgb } from '../render/paint.mjs';
import { skin } from './materials.mjs';

export const DIRECTIONS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
/** Every frame has this size, with the feet at this place. */
export const [WIDTH, HEIGHT, FOOT_X, FOOT_Y] = [96, 84, 48, 66];

/** How much of the ground's depth is seen, and how much of the height. */
const DEPTH = 0.55;
const RISE = 0.94;
const TAU = Math.PI * 2;

export const HEAD_Y = 30.5;
const HEAD_R = [12.6, 11.6];

/** Turns places around the body into places in the picture. */
export function viewOf(direction) {
  const angle = (DIRECTIONS.indexOf(direction) * TAU) / 8;
  const [fx, fy] = [Math.cos(angle), Math.sin(angle)];
  const ground = (x, z) => [-fy * x + fx * z, fx * x + fy * z];
  return {
    fx,
    fy,
    at: ([x, y, z]) => {
      const [gx, gy] = ground(x, z);
      return [gx, gy * DEPTH - y * RISE];
    },
    /** Bigger = nearer to the camera. */
    near: ([x, , z]) => ground(x, z)[1],
  };
}

/** Paints parts from back to front. add(place, draw, extra) */
function layers(view) {
  const list = [];
  return {
    add: (place, draw, extra = 0) => list.push([view.near(place) + extra, draw]),
    paint: () => list.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw()),
  };
}

const EYES = {
  // Five, four and three pixels wide: the more the face turns away, the narrower
  open: [
    ['lllll', 'dwwdl', 'dwdid', 'ddiid', 'dIIwd', '.iIi.'],
    ['llll', 'dwdl', 'dwid', 'ddii', 'dIIw', '.iI.'],
    ['lll', 'dwd', 'ddi', 'dii', 'dIw', '.i.'],
  ],
  closed: [
    ['.....', '.....', '.lll.', 'l...l', '.....', '.....'],
    ['....', '....', '.ll.', 'l..l', '....', '....'],
    ['...', '...', 'll.', '..l', '...', '...'],
  ],
  hurt: [
    ['.....', 'll...', '..ll.', 'll...', '.....', '.....'],
    ['....', 'l...', '.ll.', 'l...', '....', '....'],
    ['...', 'l..', '.l.', 'l..', '...', '...'],
  ],
  fierce: [
    ['lllll', 'lwwll', 'dwdid', 'ddiid', 'dIIwd', '.iIi.'],
    ['llll', 'lwll', 'dwid', 'ddii', 'dIIw', '.iI.'],
    ['lll', 'lwl', 'ddi', 'dii', 'dIw', '.i.'],
  ],
};
const MOUTHS = {
  smile: [
    ['M...M', '.MMM.'],
    ['M..M', '.MM.'],
    ['M.', '.M'],
  ],
  open: [
    ['MMMMM', 'MrrrM', '.MMM.'],
    ['MMMM', 'MrrM', '.MM.'],
    ['MM', 'Mr', '.M'],
  ],
  small: [
    ['.MM.', '....'],
    ['MM', '..'],
    ['M', '.'],
  ],
  shout: [
    ['.MMM.', 'MrrrM', 'MrrrM', '.MMM.'],
    ['.MM.', 'MrrM', 'MrrM', '.MM.'],
    ['MM', 'rM', 'rM', 'MM'],
  ],
};

/**
 * look: hair (material), hairLight, eyes "#rrggbb", brow, fringe(azimuth) -> how far the hair comes down,
 * tufts [[x, y, z], [x, y, z], radius][], extras(painter, view, layersAdd, pose)
 */
export function drawHead(painter, view, look, pose, center) {
  const { fx, fy, at } = view;
  const [cx, cy] = at(center);
  const [rx, ry] = HEAD_R;
  // From a point of the ball that is seen to the place on the head
  const tilt = 0.3;
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const placeOf = (u, v) => {
    const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
    const up = -v * ct + w * st;
    const toCamera = v * st + w * ct;
    // Ground directions: right on the screen = +x, to the camera = +y
    return [-fy * u + fx * toCamera, up, fx * u + fy * toCamera];
  };
  const parts = layers(view);
  const head = [0, 0, 0];
  const local = ([x, y, z]) => {
    const [px, py] = at([x, y, z]);
    return [cx + px, cy + py];
  };

  parts.add(
    head,
    () => {
      const face = painter.oval([cx, cy], rx, ry, 0, skin, { flat: 0.75, light: () => 0.08 });
      const hairLine = (x, y, z) => {
        const around = Math.atan2(x, z);
        return y > look.fringe(around) || Math.abs(around) > look.open;
      };
      const [hx, hy] = [rx + 1.1, ry + 1];
      const top = [cx, cy - 0.7];
      painter.part([top[0] - hx, top[1] - hy, top[0] + hx, top[1] + hy], look.hair, (x, y) => {
        const [u, v] = [(x - top[0]) / hx, (y - top[1]) / hy];
        if (u * u + v * v > 1) return null;
        const [px, py, pz] = placeOf(u, v);
        if (!hairLine(px, py, pz)) return null;
        const around = Math.atan2(px, pz);
        // Locks run down from the crown, and a band of light lies around the head
        const lock = Math.sin(around * 9 + Math.sin(py * 3) * 0.6) * (1 - Math.max(0, py) ** 3);
        const band = Math.exp(-(((py - 0.62 - lock * 0.06) / 0.1) ** 2)) * 0.2;
        return [
          u + lock * 0.16,
          v,
          Math.sqrt(1 - u * u - v * v),
          lock * 0.07 + band - (py < -0.2 ? 0.08 : 0),
        ];
      });
      if (fy < -0.5) return; // looks away
      const key = {
        l: rgb('#2a1524'),
        d: rgb('#3b2440'),
        w: rgb('#fffaf6'),
        i: rgb(look.eyes).map((c, i) => c * [0.6, 0.6, 0.68][i]),
        I: rgb(look.eyes),
        b: rgb(look.brow),
        p: rgb('#f79d94'),
        M: rgb('#8a2f3e'),
        r: rgb('#f0707c'),
      };
      const feature = (around, height, rows, options) => {
        const [x, z] = [Math.sin(around), Math.cos(around)];
        const flat = Math.sqrt(1 - height * height);
        const toCamera = fx * x + fy * z;
        const turned = toCamera * flat * ct + height * st;
        const side = -fy * x + fx * z;
        if (toCamera < 0.12) return;
        const size = toCamera > 0.8 ? 0 : toCamera > 0.52 ? 1 : 2;
        const art = rows[size];
        const py = cy - (height * ct - toCamera * flat * st) * ry;
        const px = cx + side * flat * rx;
        void turned;
        const facesLeft = side < 0;
        const lines =
          facesLeft && options?.mirror ? art.map((r) => [...r].reverse().join('')) : art;
        painter.stamp(
          lines,
          Math.round(px - art[0].length / 2),
          Math.round(py - art.length / 2),
          key,
          {
            onlyOver: [face],
          },
        );
      };
      const { expression = 'smile' } = pose;
      const [eyes, mouth] = {
        smile: ['open', 'smile'],
        happy: ['closed', 'open'],
        blink: ['closed', 'smile'],
        talk: ['open', 'open'],
        fierce: ['fierce', 'small'],
        shout: ['fierce', 'shout'],
        hurt: ['hurt', 'open'],
        faint: ['closed', 'small'],
      }[expression];
      const cheeks = [
        ['pppp', '.pp.'],
        ['ppp', 'pp.'],
        ['pp', 'p.'],
      ];
      const brows = [['bbbb'], ['bbb'], ['bb']];
      for (const side of [-1, 1]) {
        feature(side * 0.94, -0.42, cheeks, { mirror: true });
        feature(side * 0.5, -0.12, EYES[eyes], { mirror: true });
        feature(side * 0.5, eyes === 'fierce' ? 0.17 : 0.27, brows);
      }
      feature(0, -0.56, MOUTHS[mouth], { mirror: false });
      // The tips of the fringe lie over the brows
    },
    0,
  );
  for (const [from, to, radius, extra = 0] of look.tufts) {
    const middle = from.map((v, i) => (v + to[i]) / 2);
    parts.add(
      middle,
      () => {
        const bend = local([middle[0] * 1.12, middle[1] + 0.8, middle[2] * 1.12]);
        painter.strand([local(from), bend, local(to)], [radius, radius * 0.85, 0.35], look.hair, {
          light: (t) => 0.1 - t * 0.1,
        });
      },
      extra,
    );
  }
  look.wear?.(painter, view, parts.add, { local, center: [cx, cy], placeOf, pose, HEAD_R });
  parts.paint();
}

/** One picture. figure = squire or pella. */
export function drawChibi(figure, direction, pose) {
  const painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
  const view = viewOf(direction);
  const { lean = 0, sway = 0, bob = 0, tip = 0 } = pose;
  const body = layers(view);
  figure.drawBody(painter, view, body.add, pose);
  // The head is always in front of the body, except things that are held up before it
  const center = [sway, HEAD_Y + bob - Math.abs(tip) * 4, lean * 2.4 + tip * 9];
  body.add([0, 0, 0], () => drawHead(painter, view, figure.look, pose, center), 7);
  body.paint();
  return painter.outline(0.36);
}

/** A leg with its boot. side: 1 = right. swing: forward, lift: up. */
export function leg(painter, view, add, side, swing, lift, { cloth, boot }) {
  const hip = [side * 3.1, 9, 0];
  const foot = [side * 3.4, 1.8 + lift, swing];
  const low = hip.map((v, i) => v + (foot[i] - v) * 0.45);
  add(
    foot,
    () => {
      painter.limb(view.at(hip), view.at(foot), 3, 2.6, cloth);
      painter.limb(view.at(low), view.at(foot), 2.9, 2.9, boot);
      const toe = [foot[0], foot[1] - 0.6, foot[2] + 2.6];
      painter.limb(view.at(foot), view.at(toe), 2.8, 2.5, boot);
    },
    -2.5,
  );
}

/** An arm. hand = place of the hand. */
export function arm(painter, view, add, side, hand, { sleeve, glove, width = 2.7 }, extra = 0) {
  const shoulder = [side * 5.4, 17.2, 0];
  const elbow = shoulder.map(
    (v, i) => (v + hand[i]) / 2 + (i === 0 ? side * 0.8 : i === 1 ? -0.6 : 0),
  );
  add(
    hand,
    () => {
      painter.limb(view.at(shoulder), view.at(elbow), width, width * 0.92, sleeve);
      painter.limb(view.at(elbow), view.at(hand), width * 0.92, width * 0.8, sleeve);
      painter.oval(view.at(hand), 2.5, 2.5, 0, glove);
    },
    extra,
  );
}
