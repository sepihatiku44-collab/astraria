// Paints body parts pixel by pixel. Every shape knows which way its surface looks, so all parts are
// lit by the same light from the upper left and use only the colours of their material.
import { Picture } from './picture.mjs';

export const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** Colours from dark to light. shine: 0 = cloth, 1 = polished metal. */
export const material = (colours, { shine = 0, ambient = 0.3, contrast = 1 } = {}) => ({
  ramp: colours.split(' ').map((hex) => rgb(`#${hex}`)),
  shine,
  ambient,
  contrast,
});

const length3 = (x, y, z) => Math.hypot(x, y, z) || 1;
const LIGHT = [-0.46, -0.66, 0.6].map((v, _, all) => v / length3(...all));
/** Halfway between the light and the eye, for reflections. */
const HALF = [LIGHT[0], LIGHT[1], LIGHT[2] + 1].map((v, _, all) => v / length3(...all));

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** The colour of the line around a part whose darkest colour is this. */
export const outlineOf = (colour, darkness = 0.42) =>
  [40, 20, 46].map((dark, i) => colour[i] * darkness + dark * (1 - darkness));

export class Painter {
  constructor(width, height, originX, originY) {
    this.picture = new Picture(width, height);
    this.originX = originX;
    this.originY = originY;
    /** Which part covers each pixel. 0 = nothing. */
    this.parts = new Uint16Array(width * height);
    this.ramps = [null];
    /** The first mark of each part, 0 if its colour stays. */
    this.firstMarks = [0];
    /** Everything is drawn this much bigger, and moved by this much. See zoom(). */
    this.scale = 1;
    this.shift = [0, 0];
  }

  /** What draw() paints is bigger or smaller, as seen from center. Still painted in whole pixels. */
  zoom(factor, center, draw) {
    const { scale, shift } = this;
    this.shift = shift.map((value, i) => value + scale * center[i] * (1 - factor));
    this.scale = scale * factor;
    draw();
    this.scale = scale;
    this.shift = shift;
  }

  /** From the coordinates of the figure to pixels of the picture. */
  toPicture([x, y]) {
    return [
      x * this.scale + this.shift[0] + this.originX,
      y * this.scale + this.shift[1] + this.originY,
    ];
  }

  /**
   * Runs surface(x, y) for each pixel in a box. It returns null outside of the part, or
   * [normalX, normalY, normalZ, brighter] with brighter = extra light, 0 is normal.
   */
  part(box, mat, surface, { shadow = true } = {}) {
    const { width, height } = this.picture;
    const id = this.ramps.push(mat.ramp) - 1;
    const firstMark = mat.firstMark ?? 0;
    this.firstMarks.push(firstMark);
    const [x1, y1] = this.toPicture([box[0], box[1]]);
    const [x2, y2] = this.toPicture([box[2], box[3]]);
    const left = Math.max(0, Math.floor(x1) - 1);
    const right = Math.min(width - 1, Math.ceil(x2) + 1);
    const top = Math.max(0, Math.floor(y1) - 1);
    const bottom = Math.min(height - 1, Math.ceil(y2) + 1);
    const [zeroX, zeroY] = this.toPicture([0, 0]);
    const painted = [];
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const hit = surface((x + 0.5 - zeroX) / this.scale, (y + 0.5 - zeroY) / this.scale);
        if (!hit) continue;
        const [nx, ny, nz, brighter = 0] = hit;
        const long = length3(nx, ny, nz);
        const facing = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / long;
        const gloss = (nx * HALF[0] + ny * HALF[1] + nz * HALF[2]) / long;
        let light = mat.ambient + (1 - mat.ambient) * Math.max(0, facing) * mat.contrast + brighter;
        // A little cold light from behind keeps the dark side readable
        light += 0.14 * Math.max(0, (nx * 0.8 + ny * 0.25) / long - 0.45);
        light += mat.shine * Math.max(0, gloss) ** 14 * 0.6;
        const tone = clamp(Math.floor(light * mat.ramp.length), 0, mat.ramp.length - 1);
        this.picture.set(x, y, mat.ramp[tone], 255, firstMark && firstMark + tone);
        painted.push(y * width + x);
      }
    }
    for (const at of painted) this.parts[at] = id;
    this.onPainted?.(painted);
    if (shadow) this.contactShadow(painted, id);
    return id;
  }

  /** What lies right below or behind an edge gets darker, so parts do not melt together. */
  contactShadow(painted, id) {
    const { width, data } = this.picture;
    const done = new Set();
    for (const at of painted) {
      for (const next of [at + width, at + 1, at - 1]) {
        if (this.parts[next] === id || !this.parts[next] || done.has(next)) continue;
        done.add(next);
        this.onShadow?.(next);
        const amount = next === at + width ? 0.58 : 0.74;
        const cold = [amount, amount * 0.97, Math.min(1, amount * 1.12)];
        for (let c = 0; c < 3; c++) data[next * 4 + c] *= cold[c];
      }
    }
  }

  /** A round limb that gets thinner. a, b = [x, y]. */
  limb(a, b, thickA, thickB, mat, options = {}) {
    // Never so thin that pixels of it go missing
    const [radiusA, radiusB] = [thickA, thickB].map((r) =>
      Math.max(r, Math.min(0.6 / this.scale, r * 2)),
    );
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = dx * dx + dy * dy || 1e-6;
    const most = Math.max(radiusA, radiusB);
    const box = [
      Math.min(a[0], b[0]) - most,
      Math.min(a[1], b[1]) - most,
      Math.max(a[0], b[0]) + most,
      Math.max(a[1], b[1]) + most,
    ];
    const { bulge = 0, light } = options;
    return this.part(
      box,
      mat,
      (x, y) => {
        const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / long, 0, 1);
        const radius = radiusA + (radiusB - radiusA) * t + bulge * Math.sin(Math.PI * t);
        const [ox, oy] = [x - a[0] - dx * t, y - a[1] - dy * t];
        const far = Math.hypot(ox, oy) / radius;
        if (far > 1) return null;
        const extra = light?.(t, ox, oy) ?? 0;
        return [ox / radius, oy / radius, Math.sqrt(1 - far * far) * 0.9 + 0.1, extra];
      },
      options,
    );
  }

  /** An egg shape. angle in degrees. */
  oval(center, radiusX, radiusY, angle, mat, options = {}) {
    const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
    const most = Math.max(radiusX, radiusY);
    const [cx, cy] = center;
    return this.part(
      [cx - most, cy - most, cx + most, cy + most],
      mat,
      (x, y) => {
        const u = ((x - cx) * cos + (y - cy) * sin) / radiusX;
        const v = (-(x - cx) * sin + (y - cy) * cos) / radiusY;
        const far = u * u + v * v;
        if (far > 1) return null;
        if (options.cut?.(u, v)) return null;
        const flat = options.flat ?? 1;
        return [
          (u * cos - v * sin) * flat,
          (u * sin + v * cos) * flat,
          Math.sqrt(1 - far),
          options.light?.(u, v) ?? 0,
        ];
      },
      options,
    );
  }

  /** Cloth or armour with any outline. The surface bends down near its edges. */
  shape(points, mat, options = {}) {
    const { bevel = 3, light, tilt = [0, 0], folds } = options;
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    return this.part(
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      mat,
      (x, y) => {
        let inside = false;
        let near = Infinity;
        let [nx, ny] = [0, 0];
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [x1, y1] = points[i];
          const [x2, y2] = points[j];
          if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
          const [ex, ey] = [x2 - x1, y2 - y1];
          const t = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey || 1), 0, 1);
          const [ox, oy] = [x1 + ex * t - x, y1 + ey * t - y];
          const far = Math.hypot(ox, oy);
          if (far < near) {
            near = far;
            [nx, ny] = [ox / (far || 1), oy / (far || 1)];
          }
        }
        if (!inside) return null;
        const bend = Math.max(0, 1 - near / bevel);
        const fold = folds?.(x, y) ?? 0;
        return [
          nx * bend + tilt[0] + fold,
          ny * bend + tilt[1],
          Math.sqrt(1 - Math.min(1, bend * bend)) + 0.35,
          light?.(x, y, near) ?? 0,
        ];
      },
      options,
    );
  }

  /** A lock of hair, a ribbon or a tail: a curve that gets thinner. widths = radius along it. */
  strand(points, widths, mat, options = {}) {
    const steps = Math.max(6, (points.length - 1) * 5);
    const line = Array.from({ length: steps + 1 }, (_, i) => curvePoint(points, i / steps));
    const radiusAt = (t) => {
      const place = t * (widths.length - 1);
      const n = Math.min(widths.length - 2, Math.floor(place));
      return widths[n] + (widths[n + 1] - widths[n]) * (place - n);
    };
    const most = Math.max(...widths);
    const xs = line.map(([x]) => x);
    const ys = line.map(([, y]) => y);
    const { light } = options;
    return this.part(
      [
        Math.min(...xs) - most,
        Math.min(...ys) - most,
        Math.max(...xs) + most,
        Math.max(...ys) + most,
      ],
      mat,
      (x, y) => {
        let best = null;
        for (let i = 0; i < steps; i++) {
          const [ax, ay] = line[i];
          const [dx, dy] = [line[i + 1][0] - ax, line[i + 1][1] - ay];
          const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-6), 0, 1);
          const [ox, oy] = [x - ax - dx * t, y - ay - dy * t];
          const radius = radiusAt((i + t) / steps);
          const far = Math.hypot(ox, oy) / Math.max(0.01, radius);
          if (!best || far < best[0]) best = [far, ox / radius, oy / radius, (i + t) / steps];
        }
        const [far, nx, ny, t] = best;
        if (far > 1) return null;
        return [nx, ny, Math.sqrt(1 - far * far) + 0.15, light?.(t, nx, ny) ?? 0];
      },
      options,
    );
  }

  /** Single pixels from text. key: character to colour. "." is empty. Turns with the head. */
  stamp(rows, x, y, key, { onlyOver } = {}) {
    const [left, top] = this.toPicture([x, y]).map(Math.round);
    rows.forEach((row, j) =>
      [...row].forEach((char, i) => {
        if (char === '.' || char === ' ') return;
        const [px, py] = [left + i, top + j];
        const at = py * this.picture.width + px;
        if (onlyOver !== undefined && !onlyOver.includes(this.parts[at])) return;
        const colour = key[char];
        if (!colour) throw new Error(`No colour for "${char}"`);
        this.picture.set(px, py, colour, 255, colour.mark);
        if (this.parts[at]) return;
        this.parts[at] = this.ramps.push([colour]) - 1;
        this.firstMarks.push(0);
      }),
    );
  }

  /** A thin line, for trims, straps and seams. Only over the given parts, if there are any. */
  line(path, colours, { over, width = 1 } = {}) {
    const points = path.map((point) => this.toPicture(point));
    const { width: across, height } = this.picture;
    const steps = Math.ceil(
      points
        .slice(1)
        .reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0) * 2,
    );
    const spread = (width - 1) / 2;
    for (let i = 0; i <= steps; i++) {
      const place = (i / Math.max(1, steps)) * (points.length - 1);
      const n = Math.min(points.length - 2, Math.floor(place));
      const [a, b] = [points[n], points[n + 1]];
      const x = a[0] + (b[0] - a[0]) * (place - n);
      const y = a[1] + (b[1] - a[1]) * (place - n);
      for (let j = -spread; j <= spread; j += 0.5) {
        const [px, py] = [Math.floor(x), Math.floor(y + j)];
        if (px < 0 || py < 0 || px >= across || py >= height) continue;
        const at = py * across + px;
        if (over ? !over.includes(this.parts[at]) : !this.parts[at]) continue;
        const colour =
          colours[Math.min(colours.length - 1, Math.floor((i / (steps + 1)) * colours.length))];
        this.picture.set(px, py, colour);
      }
    }
  }

  /** A dark line around the whole figure, coloured like what it goes around. */
  outline(darkness = 0.42) {
    const { width, height, data } = this.picture;
    const found = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = y * width + x;
        if (this.parts[at]) continue;
        const near = [
          x > 0 && at - 1,
          x < width - 1 && at + 1,
          y > 0 && at - width,
          y < height - 1 && at + width,
        ].find((next) => next !== false && this.parts[next]);
        if (near === undefined) continue;
        const ramp = this.ramps[this.parts[near]];
        const firstMark = this.firstMarks[this.parts[near]];
        found.push([at, ramp[0], firstMark && firstMark + ramp.length]);
      }
    }
    for (const [at, colour, mark] of found) {
      data.set([...outlineOf(colour, darkness), 255], at * 4);
      this.picture.marks[at] = mark;
    }
    return this.picture;
  }
}

/** A smooth curve through all points (Catmull-Rom). */
export function curvePoint(points, t) {
  const place = t * (points.length - 1);
  const n = Math.min(points.length - 2, Math.floor(place));
  const f = place - n;
  const at = (i) => points[clamp(i, 0, points.length - 1)];
  const [p0, p1, p2, p3] = [at(n - 1), at(n), at(n + 1), at(n + 2)];
  return [0, 1].map(
    (k) =>
      0.5 *
      (2 * p1[k] +
        (p2[k] - p0[k]) * f +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f +
        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f * f * f),
  );
}
