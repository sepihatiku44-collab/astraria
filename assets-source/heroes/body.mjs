// Parts that several heroes share.
import { add, local, mix, polar } from '../render/skeleton.mjs';
import { GOLD_LINE } from './materials.mjs';

export const angleOf = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
/** What is behind the body is darker. */
export const shade = (near) => () => (near ? 0 : -0.12);

/** upper, lower, hand: materials. sizes: radius at the shoulder, elbow, wrist and hand. */
export function drawArm(painter, { shoulder, elbow, hand }, near, options) {
  const { upper, lower, hand: glove, sizes = [2.6, 2.2, 1.8, 2] } = options;
  const light = shade(near);
  painter.limb(shoulder, elbow, sizes[0], sizes[1], upper, { light });
  painter.limb(elbow, mix(elbow, hand, 0.86), sizes[1] + 0.1, sizes[2], lower, {
    bulge: 0.3,
    light,
  });
  painter.oval(hand, sizes[3], sizes[3], 0, glove, { light });
}

/** A golden ring around a limb. at: 0 = first joint, 1 = second. */
export function ring(painter, a, b, at, radius, colours = GOLD_LINE) {
  const middle = mix(a, b, at);
  const side = polar(angleOf(a, b) + 90, radius);
  painter.line([[middle[0] - side[0], middle[1] - side[1]], add(middle, side)], colours);
}

export function drawLeg(painter, { root, knee, ankle, angle }, near, options) {
  const { upper, lower, boot, top = 0.35, sizes = [4, 3, 2.2] } = options;
  const light = shade(near);
  painter.limb(root, knee, sizes[0], sizes[1], upper, { light });
  painter.limb(knee, ankle, sizes[1], sizes[2], lower, { bulge: 0.6, light });
  painter.limb(mix(knee, ankle, top), ankle, sizes[1] + 0.3, sizes[2] + 0.4, boot, {
    bulge: 0.3,
    light,
  });
  const foot = local(ankle, angle);
  painter.shape(
    [foot(-2.6, -2), foot(2.2, -2), foot(4.6, 0.6), foot(6.4, 1.9), foot(6.4, 3.2), foot(-3, 3.2)],
    boot,
    { bevel: 2, light },
  );
  return foot;
}

/** Cloth never folds up into a line: its two edges keep a distance that grows towards the end. */
export function spread(back, front, atTop, atEnd) {
  const edges = [[], []];
  back.forEach((b, i) => {
    const f = front[i];
    const [above, below] = [Math.max(0, i - 1), Math.min(back.length - 1, i + 1)];
    const along = angleOf(mix(back[above], front[above], 0.5), mix(back[below], front[below], 0.5));
    const side = polar(along + 90, 1); // to the back edge
    const half = ((b[0] - f[0]) * side[0] + (b[1] - f[1]) * side[1]) / 2;
    const least = (atTop + ((atEnd - atTop) * i) / (back.length - 1)) / 2;
    const push = Math.max(0, least - half);
    edges[0].push(add(b, [side[0] * push, side[1] * push]));
    edges[1].push(add(f, [-side[0] * push, -side[1] * push]));
  });
  return edges;
}

/** A coat tail, a cape or a skirt panel between two swinging strings. */
export function drawPanel(painter, back, front, mat, options = {}) {
  const { flare = [0, 0], light = 0, trim, folds = 0.5, inside } = options;
  const { width = [3, 6] } = options;
  const [b, f] = spread(
    back.map(([x, y], i) => [x + i * flare[0], y]),
    front.map(([x, y], i) => [x + i * flare[1], y]),
    ...width,
  );
  const part = painter.shape([...b, ...f.toReversed()], mat, {
    bevel: 2.4,
    folds: (x, y) => Math.sin(x * 0.9 + y * 0.17) * folds,
    light: () => light,
  });
  if (inside) {
    painter.shape(
      [...b.map(([x, y]) => [x + 1.6, y]), ...f.map(([x, y]) => [x - 1.4, y - 1.6]).toReversed()],
      inside,
      {
        bevel: 2,
        shadow: false,
        light: () => light,
      },
    );
  }
  if (trim) {
    const ends = [b.at(-1), f.at(-1)];
    const above = [b.at(-2), f.at(-2)];
    const [p, q] = ends.map((point, i) => mix(point, above[i], 0.22));
    painter.line([mix(p, q, 0.02), mix(p, q, 0.98)], trim, { over: [part], width: 1.4 });
    painter.line(
      b.map(([x, y]) => [x + 1, y]),
      trim,
      { over: [part] },
    );
  }
  return part;
}

/** A flower with five petals. */
export function drawFlower(painter, center, size, petal, heart, turn = 0) {
  for (let i = 0; i < 5; i++) {
    const angle = i * 72 + turn;
    painter.oval(add(center, polar(angle, size * 0.62)), size * 0.62, size * 0.42, angle, petal, {
      shadow: false,
    });
  }
  painter.oval(center, size * 0.32, size * 0.32, 0, heart, { shadow: false });
}
