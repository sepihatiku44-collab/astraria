// The figure that everyone wears their gear on: about three heads tall, seen a little from above.
// Every part has a place around the body: x = its right hand side, y = up, z = the way it looks.
// Turning these places gives all eight directions from one description, already as flat pixel
// pictures. The game itself only shows sprites.
import { Painter } from '../render/paint.mjs';
import { Picture } from '../render/picture.mjs';

export { Picture };

export const DIRECTIONS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
/** Every frame of every layer has this size, with the feet at this place. So layers always fit. */
export const [WIDTH, HEIGHT, FOOT_X, FOOT_Y] = [128, 116, 64, 92];

/** How much of the ground's depth is seen, and how much of the height. */
const DEPTH = 0.5;
const RISE = 0.95;
const TAU = Math.PI * 2;
const OUTLINE = 0.34;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const plus = (a, b, times = 1) => a.map((v, i) => v + b[i] * times);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** The joint between two bones. hint = the way it points. */
function joint(a, b, first, second, hint) {
  const way = sub(b, a);
  const long = Math.hypot(...way);
  if (long >= first + second) return between(a, b, first / (first + second));
  const ahead = way.map((v) => v / long);
  const along = (first ** 2 - second ** 2 + long ** 2) / (2 * long);
  const out = plus(hint, ahead, -dot(hint, ahead));
  const size = Math.hypot(...out) || 1;
  const height = Math.sqrt(Math.max(0, first ** 2 - along ** 2));
  return plus(plus(a, ahead, along), out, height / size);
}

/** Where everything of the body is in a pose. See clips.mjs. */
export function jointsOf(pose) {
  const {
    bob = 0,
    lean = 0,
    sway = 0,
    tip = 0,
    twist = 0,
    stride = 0,
    lift = [0, 0],
    feet = [],
  } = pose;
  const [sin, cos] = [Math.sin(twist), Math.cos(twist)];
  const hip = [0, 18.5 + bob, 0];
  const chest = [sway * 0.5, 31 + bob, lean * 1.7];
  const shoulder = (side) => [chest[0] + side * 6.9 * cos, 35.2 + bob, lean * 2 - side * 6.9 * sin];
  const leg = (side, i) => {
    const top = [side * 3.3, 18 + bob, 0];
    // A kick says where the foot is
    const ankle = feet[i] ?? [side * 4.9, 3 + lift[i], side * stride];
    return { hip: top, ankle, knee: joint(top, ankle, 8.6, 8.4, [side * 0.35, 0, 1]) };
  };
  const arm = (side, { hand }) => {
    const top = shoulder(side);
    return { shoulder: top, hand, elbow: joint(top, hand, 8, 8, [side, -0.5, -0.7]) };
  };
  return {
    hip,
    chest,
    neck: [sway * 0.7, 38.5 + bob, lean * 2.2],
    head: [sway, 48.6 + bob - Math.abs(tip) * 5, lean * 2.8 + tip * 10],
    legs: [leg(1, 0), leg(-1, 1)],
    arms: [arm(1, pose.right), arm(-1, pose.left)],
  };
}

/** Collects parts, sorts them by how near they are, and paints them. */
export class Rig {
  constructor(direction, pose) {
    const angle = (DIRECTIONS.indexOf(direction) * TAU) / 8;
    [this.fx, this.fy] = [Math.cos(angle), Math.sin(angle)];
    this.pose = pose;
    this.joints = jointsOf(pose);
    this.painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y);
    this.parts = [];
    this.owner = 'base';
  }

  /** Right on the screen, and to the camera. */
  ground(x, z) {
    return [-this.fy * x + this.fx * z, this.fx * x + this.fy * z];
  }
  at([x, y, z]) {
    const [gx, gy] = this.ground(x, z);
    return [gx, gy * DEPTH - y * RISE];
  }
  /** Bigger = nearer to the camera. */
  near([x, , z]) {
    return this.ground(x, z)[1];
  }

  /** layer: "front", "back", or "auto" for what can be on both sides of the body. */
  add(place, draw, { extra = 0, layer = 'front' } = {}) {
    const depth = this.near(place) + extra;
    const side = layer === 'auto' ? (depth < 0 ? 'back' : 'front') : layer;
    const owner = this.owner === 'base' ? 'base' : side;
    // What belongs to the layer behind the body is behind it, wherever it is
    this.parts.push({ depth: side === 'back' ? depth - 100 : depth, draw, owner });
  }

  /** A round limb between places. */
  limb(a, b, from, to, mat, options) {
    return this.painter.limb(this.at(a), this.at(b), from, to, mat, options);
  }
  ball(place, rx, ry, mat, options) {
    return this.painter.oval(this.at(place), rx, ry, options?.angle ?? 0, mat, options);
  }

  /**
   * Cloth or armour around the body. levels: [y, radius to the sides, radius to the front, z, x][]
   * from top to bottom. covers(around, y): is there cloth? around: 0 = in front, + = to its right.
   * inside: the half that is turned away, seen through an opening.
   */
  wrap(levels, mat, { covers = () => true, folds, inside = false, light, shadow } = {}) {
    const { fx, fy } = this;
    const [highest, lowest] = [levels[0][0], levels[levels.length - 1][0]];
    const levelAt = (y) => {
      let i = 0;
      while (i < levels.length - 2 && y < levels[i + 1][0]) i++;
      const [a, b] = [levels[i], levels[i + 1]];
      const t = Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0] || 1)));
      const value = (n) => (a[n] ?? 0) + ((b[n] ?? 0) - (a[n] ?? 0)) * t;
      const slope = (b[1] - a[1]) / Math.max(0.5, a[0] - b[0]);
      return { rx: value(1), rz: value(2), z: value(3), x: value(4), slope };
    };
    const most = Math.max(...levels.map(([, rx, rz]) => Math.max(rx, rz)));
    const middles = levels.map(([y, , , z = 0, x = 0]) => this.at([x, y, z]));
    const box = [
      Math.min(...middles.map(([x]) => x)) - most,
      Math.min(...middles.map(([, y]) => y)) - most * DEPTH,
      Math.max(...middles.map(([x]) => x)) + most,
      Math.max(...middles.map(([, y]) => y)) + most * DEPTH,
    ];
    return this.painter.part(
      box,
      mat,
      (px, py) => {
        let y = -py / RISE;
        let hit = null;
        for (let i = 0; i < 5; i++) {
          const { rx, rz, z, x, slope } = levelAt(y);
          const [middleX, middleY] = this.ground(x, z);
          const [a, b] = [-fy * rx, fx * rz];
          const wide = Math.hypot(a, b);
          const u = (px - middleX) / wide;
          if (Math.abs(u) > 1) {
            hit = null;
            y += 0.6; // maybe wider further up or down
            continue;
          }
          const turn = Math.atan2(b, a);
          const angles = [Math.asin(u) - turn, Math.PI - Math.asin(u) - turn];
          const depthOf = (angle) => fx * rx * Math.sin(angle) + fy * rz * Math.cos(angle);
          angles.sort((p, q) => depthOf(q) - depthOf(p));
          const around = angles[inside ? 1 : 0];
          y = ((middleY + depthOf(around)) * DEPTH - py) / RISE;
          hit = { around, rx, rz, slope };
        }
        if (!hit || y > highest || y < lowest) return null;
        const around = Math.atan2(Math.sin(hit.around), Math.cos(hit.around));
        if (!covers(around, y)) return null;
        const [ox, oz] = [Math.sin(around) / hit.rx, Math.cos(around) / hit.rz];
        const long = Math.hypot(ox, oz);
        const side = inside ? -1 : 1;
        const [nx, nz] = this.ground((ox / long) * side, (oz / long) * side);
        const fold = folds?.(around, y) ?? 0;
        return [
          nx + fold,
          hit.slope * 0.5 * side - 0.1,
          Math.max(0.15, nz) + 0.2,
          (inside ? -0.3 : 0) + (light?.(around, y) ?? 0),
        ];
      },
      { shadow },
    );
  }

  /** Paints everything. Returns a picture for each layer. */
  paint() {
    const { painter } = this;
    const owners = new Array(WIDTH * HEIGHT).fill(null);
    const shaded = new Array(WIDTH * HEIGHT).fill(null);
    let current = 'base';
    painter.onPainted = (pixels) => {
      for (const at of pixels) {
        owners[at] = current;
        shaded[at] = null;
      }
    };
    painter.onShadow = (at) => {
      if (owners[at] === 'base' && current !== 'base') shaded[at] = current;
    };
    for (const { draw, owner } of [...this.parts].sort((a, b) => a.depth - b.depth)) {
      current = owner;
      draw();
    }
    const layers = {};
    const layerOf = (name) => (layers[name] ??= new Picture(WIDTH, HEIGHT));
    // The line around a part belongs to its layer
    const parts = painter.parts.slice();
    const picture = painter.outline(OUTLINE);
    for (let at = 0; at < owners.length; at++) {
      const [x, y] = [at % WIDTH, Math.floor(at / WIDTH)];
      const put = (name, colour, alpha) => layerOf(name).set(x, y, colour, alpha);
      if (parts[at]) {
        put(owners[at], picture.data.subarray(at * 4, at * 4 + 3), 255);
        // Gear throws its shadow also on what is worn below it
        if (shaded[at]) put(shaded[at], SHADOW, 92);
      } else if (picture.data[at * 4 + 3]) {
        const next = [at - 1, at + 1, at - WIDTH, at + WIDTH].find((n) => parts[n]);
        put(owners[next], picture.data.subarray(at * 4, at * 4 + 3), 255);
      }
    }
    return layers;
  }
}
const SHADOW = [44, 20, 48];

/**
 * Draws one thing that is worn, as it is seen on the figure: what the figure hides is left out.
 * base: draws what it is worn on, or null. Returns { front?, back? }, or { base } for the figure.
 */
export function drawLayer(base, item, direction, pose) {
  const rig = new Rig(direction, pose);
  base?.(rig);
  if (item) {
    rig.owner = 'item';
    item(rig);
  }
  return rig.paint();
}

/** Lays pictures over each other, the first at the back. */
export function stack(pictures) {
  const out = new Picture(WIDTH, HEIGHT);
  for (const { data } of pictures.filter(Boolean)) {
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      if (alpha === 0) continue;
      const under = (out.data[i + 3] / 255) * (1 - alpha);
      for (let c = 0; c < 3; c++) {
        out.data[i + c] = (data[i + c] * alpha + out.data[i + c] * under) / (alpha + under);
      }
      out.data[i + 3] = (alpha + under) * 255;
    }
  }
  return out;
}
