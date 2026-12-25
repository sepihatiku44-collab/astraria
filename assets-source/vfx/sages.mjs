// The breath of the Stillfist, the sky of the Starsage and the light of the Dawnkeeper.
import { clamp, clouds, Energy, lerp, noise, seeded, smooth } from '../render/energy.mjs';
import { halo, sunburst, tide, wards, wisps } from './auras.mjs';
import { sweep, wheel } from './blades.mjs';
import { aura, bolt, turned } from './callings.mjs';
import { explosion, impact, lightning, pillar } from './effects.mjs';
import { eight, MIDDLE, ring, sigil } from './index.mjs';
import { cracks, fallingStar } from './things.mjs';

const TAU = Math.PI * 2;
const SQUASH = 0.74;
const [WIDTH, HEIGHT, FEET] = [112, 104, 84];
const AROUND = [0.5, FEET / HEIGHT];
const frames = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / (count - 1), i));
const cycle = (count, draw) => Array.from({ length: count }, (_, i) => draw(i / count, i));
const gauss = (v, wide) => Math.exp(-((v / wide) ** 2));

/** The air before a fist: a ring that is seen from the side, and lines that follow the blow. */
const gust = (element, angle, { size = 116, count = 5 } = {}) => {
  const way = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(way), Math.sin(way)];
  return frames(count, (t) => {
    const energy = new Energy(size, size);
    const front = lerp(22, 44, 1 - (1 - t) ** 2);
    const [thin, tall] = [lerp(4, 8, t), lerp(9, 21, t)];
    energy.add((x, y) => {
      const [u, v] = [x * cos + y * sin, y * cos - x * sin];
      const far = Math.hypot((u - front) / thin, v / tall);
      const edge = gauss(far - 1, lerp(0.3, 0.16, t)) * (u > front ? 1.4 : 0.6);
      const back = front - u;
      const cone = back > 0 && back < 30 ? clamp(1 - Math.abs(v) / (3 + tall * 0.6)) : 0;
      const line = noise(v * 0.5 + 9, u * 0.05 - t * 3, 5) ** 2 * 2.2;
      return (edge + cone * line * (1 - back / 30)) * (1.2 - t * 0.8);
    });
    return energy.toPicture(element);
  });
};

/** How far a place is inside a line with a round end. Below 0 = outside. */
const inLine = (x, y, [ax, ay], [bx, by], from, to) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return lerp(from, to, t) - Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const FINGERS = [
  // [root, tip, half the width at both]
  [[-15, -14], [-21, -47], 6.4, 4.6],
  [[-5, -19], [-7, -58], 6.8, 4.8],
  [[6, -19], [7.5, -56], 6.6, 4.6],
  [[15.5, -14], [20, -44], 5.8, 4],
  [[-14, 8], [-33, -13], 7, 4.8],
];
/** An open hand of light, as big as whoever sent it. Origin: the middle of the palm. */
const palm = (element, { width = 104, height = 128, count = 9 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height, width / 2, height * 0.6);
    const size = lerp(0.62, 1.12, 1 - (1 - t) ** 3);
    const gone = smooth(0.45, 1, t);
    energy.add((px, py) => {
      const [x, y] = [px / size, py / size];
      let inside = 21 - Math.hypot(x, (y - 3) * 0.86);
      for (const [from, to, a, b] of FINGERS) {
        const finger = inLine(x, y, from, to, a, b);
        // A thin dark line stays between two fingers
        inside =
          finger > 0 && inside > 0 && y < -20 ? Math.max(finger, inside) : Math.max(inside, finger);
      }
      if (inside < 0) return 0.75 * Math.exp(inside / 4) * (1 - gone);
      const edge = gauss(inside - 1, 1.5) * 1.5;
      const lines =
        gauss(Math.hypot(x + 16, y - 16) - 21, 1.1) * 0.8 +
        gauss(Math.hypot(x - 4, y + 24) - 21, 1.1) * (y > -8 ? 0.7 : 0) +
        gauss(Math.hypot(x, y - 3) - 8, 1.1) * 0.9;
      const worn = clamp((noise(x * 0.13, y * 0.13 + t * 2, 3) - gone * 1.15 + 0.28) * 4);
      return (0.42 + edge + lines + 0.25 * clamp(1 - Math.hypot(x, y) / 20)) * worn;
    });
    return energy.toPicture(element);
  });

/** Half the width of a bell. v: 0 at the top, 1 at the rim. */
const bellHalf = (v) =>
  0.5 * Math.sqrt(clamp(v * 5)) + 0.16 * v + 0.34 * clamp((v - 0.6) / 0.4) ** 2.2;
/** A temple bell of light stands over somebody, trembles and goes out. Origin: the ground. */
const bell = (element, { width = 148, height = 164, count = 12 } = {}) =>
  frames(count, (t, i) => {
    const energy = new Energy(width, height, width / 2, height - 24);
    const come = smooth(0, 0.16, t);
    const gone = smooth(0.45, 1, t);
    const shake = Math.sin(i * 2.4) * 3.4 * (1 - t);
    const [tall, wide] = [112, 66];
    energy.add((px, py) => {
      const v = (py + tall) / tall + (1 - come) * 0.4;
      const x = px - shake * (1 - v);
      if (v < 0) {
        // The loop it hangs from
        return gauss(Math.hypot(x, (py + tall + 7) * 1.1) - 6, 1.7) * 1.2 * (1 - gone);
      }
      const half = bellHalf(clamp(v)) * wide;
      const side = x / Math.max(1, half);
      // The rim is a circle that is seen a little from above
      const low = Math.sqrt(Math.max(0, 1 - (px / wide) ** 2)) * 15;
      const rim = gauss(Math.hypot(px / wide, py / 15) - 1, 0.05) * 1.5;
      if (py > low || (v > 1 && Math.abs(px) > wide)) return rim * (1 - gone);
      if (Math.abs(side) > 1.06)
        return rim * (1 - gone) + 0.35 * Math.exp((half - Math.abs(x)) / 4) * (1 - gone);
      const round = Math.abs(side);
      const bow = py - Math.sqrt(Math.max(0, 1 - side * side)) * 13 * v;
      const band = gauss(bow + 82, 1.3) + gauss(bow + 40, 1.3) + gauss(bow + 34, 1);
      const knobs =
        bow > -78 && bow < -46
          ? 0.5 * gauss(Math.sin(side * 7) * Math.sin(bow * 0.28), 0.34) * (1 - round)
          : 0;
      const shine = gauss(side + 0.5, 0.13) * 0.55;
      const wave = 0.3 * Math.max(0, Math.sin(py * 0.24 - t * 26)) * (1 - round);
      const light = 0.16 + smooth(0.8, 1, round) * 1.25 + band * 0.85 + knobs + shine + wave + rim;
      return light * clamp((noise(px * 0.1, py * 0.1, 4) - gone * 1.1 + 0.25) * 5);
    });
    return energy.toPicture(element, { dither: 0.7 });
  });

/** Two ribbons of breath that rise around the body. side: the half behind it, or before it. */
const ribbons = (element, side, { count = 16 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (const start of [0, 0.5]) {
      const at = (up) => {
        const a = (up * 1.5 + start + t) * TAU;
        const wide = 33 * (0.78 + 0.3 * Math.sin(up * Math.PI));
        return { x: Math.cos(a) * wide, y: 2 - up * 74 + Math.sin(a) * 11, near: Math.sin(a) };
      };
      const steps = 44;
      for (let n = 0; n < steps; n++) {
        const [a, b] = [at(n / steps), at((n + 1) / steps)];
        if (a.near >= 0 !== (side === 'front')) continue;
        const up = n / steps;
        const fade = Math.sin(up * Math.PI) ** 0.7;
        const line = [
          [a.x, a.y],
          [b.x, b.y],
        ];
        energy.line(line, 0.7 + fade * 2.2, { glow: 1.7, power: 0.62 * fade + 0.1 });
      }
    }
    return energy.toPicture(element, { dither: 0.6 });
  });

/** A small shield with a crack through it: hits on this monster are stronger now. */
const openGuard = (element, { count = 8 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(30, 32, 15, 14);
    const apart = 1.5 + Math.sin(t * TAU) * 0.8;
    const jag = (y) => (Math.abs((((y + 20) / 7) % 1) - 0.5) - 0.25) * 9;
    energy.add((px, y) => {
      const side = px < jag(y) ? -1 : 1;
      const x = px - side * apart;
      if (side * (x - jag(y)) < 0) return 0;
      const v = (y + 9) / 20;
      if (v < 0 || v > 1) return 0;
      const half = 9 * (v < 0.4 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - 0.4) / 0.6) ** 1.8)));
      const inside = Math.min(half - Math.abs(x), v * 20);
      return inside < 0 ? 0 : 0.5 + gauss(inside - 0.6, 1) * 1.1;
    });
    return energy.toPicture(element, { dither: 0.2 });
  });

/** A hole that turns and swallows light. Its middle is as dark as the night. Origin: the middle. */
const well = (element, { radius = 92, count = 12 } = {}) => {
  const [width, height] = [radius * 2 + 10, Math.round((radius * 2 + 10) * SQUASH)];
  return cycle(count, (t) =>
    new Energy(width, height)
      .add((x, y) => {
        const v = y / SQUASH;
        const far = Math.hypot(x, v) / radius;
        if (far > 1.03) return 0;
        const around = Math.atan2(v, x) / TAU;
        // Three arms that are drawn in
        const arm = (((around * 3 - Math.log(far + 0.06) * 1.1 + t) % 1) + 1) % 1;
        const dust = noise(
          Math.cos(around * TAU) * far * 9 + 20,
          Math.sin(around * TAU) * far * 9 + 20,
          4,
        );
        const hole = smooth(0.2, 0.32, far);
        const edge = gauss(far - 0.29, 0.035) * 1.7;
        const light = (1 - arm) ** 2.2 * (0.35 + dust) * 1.3 * (1 - far * 0.55) * hole;
        return 0.12 * smooth(1.03, 0.86, far) + light * smooth(1.02, 0.8, far) + edge;
      })
      .toPicture(element, { dither: 0.9 }),
  );
};

/** A piece of night on the ground, with stars in it. Origin: the middle. */
const night = (element, { radius = 124, count = 8 } = {}) => {
  const [width, height] = [radius * 2 + 10, Math.round((radius * 2 + 10) * SQUASH)];
  const random = seeded(91);
  const list = Array.from({ length: 34 }, (_, n) => {
    const [a, far] = [random() * TAU, Math.sqrt(random()) * radius * 0.88];
    return {
      x: Math.cos(a) * far,
      y: Math.sin(a) * far * SQUASH,
      big: n % 6 === 0,
      late: random(),
    };
  });
  return cycle(count, (t) => {
    const energy = new Energy(width, height);
    energy.add((x, y) => {
      const v = y / SQUASH;
      const far = Math.hypot(x, v) / radius;
      if (far > 1.03) return 0;
      const milk =
        smooth(0.45, 0.8, clouds(x * 0.03 + 7, v * 0.03 + 7)) * gauss(x * 0.6 + v * 0.8, 44);
      return (0.13 + milk * 0.34) * smooth(1.03, 0.93, far) + gauss(far - 0.965, 0.016) * 0.9;
    });
    for (const { x, y, big, late } of list) {
      const shine = 0.45 + 0.55 * Math.sin((t + late) * TAU) ** 2;
      const size = (big ? 5 : 1.6) * shine;
      for (const [dx, dy] of big
        ? [
            [size, 0],
            [0, size],
          ]
        : [[0.6, 0]])
        energy.line(
          [
            [x - dx, y - dy],
            [x, y],
            [x + dx, y + dy],
          ],
          0.8,
          { glow: 1, power: 1.3 * shine, taper: big },
        );
    }
    return energy.toPicture(element, { dither: 0.7 });
  });
};

/** A cloud that is full of light. Origin: its middle. */
const thunderhead = (element, { width = 236, height = 96, count = 8 } = {}) => {
  const random = seeded(17);
  const puffs = Array.from({ length: 15 }, (_, n) => {
    const place = (n / 14) * 2 - 1;
    return [
      place * 92,
      (random() - 0.65) * 26 * (1 - place * place) - 2,
      17 + (1 - place * place) * 15 + random() * 5,
    ];
  });
  return cycle(count, (t, i) => {
    const energy = new Energy(width, height, width / 2, height * 0.56);
    const flash = [0, 0, 0.9, 0.3, 0, 0, 0.6, 0.15][i % 8];
    energy.add((x, y) => {
      let top = -1;
      for (const [px, py, r] of puffs) {
        const drift = Math.sin(t * TAU + px) * 1.5;
        const inside = 1 - Math.hypot((x - px - drift) / r, (y - py) / (r * 0.8));
        // Every puff is lit from above
        if (inside > 0) top = Math.max(top, inside * 0.35 + clamp((py - y) / r + 0.35) * 0.62);
      }
      if (top < 0) return 0;
      const inner = flash * gauss(x - (i < 4 ? -34 : 40), 38) * gauss(y - 6, 26);
      return 0.13 + top * 0.42 * (0.6 + 0.8 * clouds(x * 0.06, y * 0.09, 2)) + inner;
    });
    return energy.toPicture(element, { dither: 1 });
  });
};

/** Planets on their ways around somebody. side: behind the body, or before it. */
const orbits = (element, side, { count = 20 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (const [n, [wide, flat, tilt, high, size]] of [
      [46, 12, -0.3, -26, 5],
      [38, 10, 0.42, -40, 3.8],
      [30, 9, 0.02, -10, 3],
    ].entries()) {
      const at = (share) => {
        const a = share * TAU;
        const [u, v] = [Math.cos(a) * wide, Math.sin(a) * flat];
        return [
          u * Math.cos(tilt) - v * Math.sin(tilt),
          high + u * Math.sin(tilt) + v * Math.cos(tilt),
        ];
      };
      const [from, to] = side === 'front' ? [0, 0.5] : [0.5, 1];
      for (let k = 0; k < 22; k++) {
        const share = lerp(from, to, k / 22);
        const behind = (((t + n / 3 - share) % 1) + 1) % 1;
        energy.line([at(share), at(share + 0.5 / 22)], 0.6, {
          glow: 1.1,
          power: 0.32 + 1.1 * (1 - behind) ** 5,
        });
      }
      const place = (((t + n / 3) % 1) + 1) % 1;
      if (place < 0.5 !== (side === 'front')) continue;
      const [cx, cy] = at(place);
      energy.add((x, y) => clamp(1.8 - Math.hypot(x - cx, y - cy) / size) * 1.1);
      if (n === 0)
        energy.line(
          [
            [cx - 9, cy + 2.4],
            [cx, cy],
            [cx + 9, cy - 2.4],
          ],
          0.9,
          { glow: 0.8, power: 1, taper: true },
        );
    }
    return energy.toPicture(element, { dither: 0.4 });
  });

/** A ring of light that is thrown flat and turns. */
const thrownHalo = (element, { radius = 21, count = 6 } = {}) => {
  const size = radius * 2 + 18;
  return cycle(count, (t) =>
    new Energy(size, Math.round(size * 0.8))
      .add((x, y) => {
        const v = y / 0.62;
        const far = Math.hypot(x, v) / radius;
        const around = Math.atan2(v, x) / TAU + t / 3;
        const run = (((around * 3) % 1) + 1) % 1;
        const tooth = gauss(((((around * 9) % 1) + 1) % 1) - 0.5, 0.2);
        return (
          gauss(far - 0.86, 0.1) * (1 + 0.8 * (1 - run)) +
          gauss(far - 1.12, 0.08) * tooth * 1.1 +
          gauss(far - 0.52, 0.05) * 0.55 +
          (far < 0.86 ? 0.13 : 0)
        );
      })
      .toPicture(element),
  );
};

/** Two wings as high as a house. open: from and to, 0 = folded around, 1 = wide. Origin: the ground. */
const greatWings = (element, { width = 236, height = 158, count = 12, open: [from, to] }) =>
  frames(count, (t) => {
    const energy = new Energy(width, height, width / 2, height - 22);
    const open = lerp(from, to, smooth(0, 0.55, t));
    const light = smooth(0, 0.14, t) * (1 - smooth(0.66, 1, t));
    for (const side of [1, -1]) {
      const root = [side * 9, -36];
      // The arm of the wing, and three rows of feathers that hang from it
      const wrist = [side * lerp(20, 50, open), lerp(-92, -112, open)];
      const tip = [side * lerp(6, 104, open), lerp(-104, -92, open)];
      const arm = (s) =>
        [0, 1].map((k) => (1 - s) ** 2 * root[k] + 2 * s * (1 - s) * wrist[k] + s * s * tip[k]);
      for (const [row, many, long, thick] of [
        [0, 11, 66, 3.4],
        [1, 10, 44, 3],
        [2, 9, 25, 2.6],
      ])
        for (let n = 0; n < many; n++) {
          const s = 0.12 + (n / (many - 1)) * 0.88;
          const start = arm(s);
          const lean = lerp(-0.3, lerp(0.15, 1.5, s ** 1.6), open);
          const far = long * lerp(0.75, 1, s) * lerp(0.86, 1, open);
          const at = (part, bend) => [
            start[0] + side * Math.sin(lean + bend) * far * part,
            start[1] + Math.cos(lean + bend) * far * part,
          ];
          energy.line([start, at(0.55, 0.12), at(1, 0)], thick, {
            ...{ glow: 1.1, power: (0.4 + row * 0.16) * light, taper: true },
          });
        }
      energy.line([root, arm(0.35), arm(0.7), tip], 2.8, {
        glow: 2,
        power: 1.2 * light,
        taper: true,
      });
    }
    return energy.toPicture(element);
  });

/** Feathers that fly around somebody. side: behind the body, or before it. */
const feathers = (element, side, { count = 16, many = 6 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (let n = 0; n < many; n++) {
      const a = ((n + t) / many) * TAU;
      const near = Math.sin(a);
      if (near >= 0 !== (side === 'front')) continue;
      const [cx, cy] = [Math.cos(a) * 38, -30 + near * 13 + Math.sin(a * 2) * 9];
      const lean = -1.15 + Math.cos(a) * 0.5;
      const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
      energy.add((x, y) => {
        const [u, v] = [(x - cx) * cos + (y - cy) * sin, (y - cy) * cos - (x - cx) * sin];
        const s = (u + 13) / 26;
        if (s < -0.15 || s > 1) return 0;
        const bow = v - Math.sin(clamp(s) * Math.PI) * 2;
        const quill = clamp(1.3 - Math.abs(bow) / 0.8) * 0.8;
        if (s < 0.12) return quill;
        const half = 5 * Math.sin(((s - 0.12) / 0.88) * Math.PI) ** 0.6 * (1.1 - s * 0.35);
        const off = Math.abs(bow) / half;
        if (off > 1) return 0;
        return (
          0.55 + smooth(0.6, 1, off) * 0.4 + quill * 0.6 + 0.16 * Math.sin(u * 1.6 + Math.abs(bow))
        );
      });
    }
    return energy.toPicture(element, { dither: 0.3 });
  });

/** Notes of a song that rise around somebody. */
const notes = (element, side, { count = 18, many = 5 } = {}) =>
  cycle(count, (t) => {
    const energy = new Energy(WIDTH, HEIGHT, WIDTH / 2, FEET);
    for (let n = 0; n < many; n++) {
      const up = (t + n / many) % 1;
      const a = n * 2.4 + up * 2.6;
      if (Math.sin(a) >= 0 !== (side === 'front')) continue;
      const [x, y] = [Math.cos(a) * 36, 2 - up * 68 + Math.sin(a) * 9];
      const power = Math.sin(up * Math.PI) ** 0.6;
      energy.add(
        (px, py) =>
          clamp(1.9 - Math.hypot((px - x) / 4.6, (py - y + (px - x) * 0.3) / 3.4)) * power,
      );
      const top = y - 14;
      energy.line(
        [
          [x + 3.6, y - 1],
          [x + 3.6, top],
        ],
        0.9,
        { glow: 0.9, power },
      );
      if (n % 2)
        energy.line(
          [
            [x + 3.6, top],
            [x + 8, top + 4],
            [x + 7, top + 9],
          ],
          1.2,
          { glow: 0.9, power, taper: true },
        );
      else {
        energy.line(
          [
            [x + 3.6, top],
            [x + 13, top - 2.4],
            [x + 13, y - 4],
          ],
          1,
          { glow: 0.9, power },
        );
        energy.add(
          (px, py) => clamp(1.7 - Math.hypot((px - x - 9.6) / 4.2, (py - y + 3.2) / 3.2)) * power,
        );
      }
    }
    return energy.toPicture(element, { dither: 0.3 });
  });

/** Two notes that belong together, for the icon. */
const songNote = (element) => {
  const energy = new Energy(28, 28);
  for (const x of [-9, 4]) {
    energy.add((px, py) =>
      clamp(1.9 - Math.hypot((px - x) / 4.4, (py - 8 + (px - x) * 0.3) / 3.4)),
    );
    const stem = [
      [x + 3.6, 8],
      [x + 3.6, x < 0 ? -8 : -10],
    ];
    energy.line(stem, 1, { glow: 0.9 });
  }
  const beam = [
    [-5.4, -8],
    [7.6, -10],
  ];
  energy.line(beam, 2, { glow: 0.9 });
  return energy.toPicture(element, { dither: 0.3 });
};

/** The sun comes up behind somebody, with rays over the whole sky. Origin: the ground. */
const sunrise = (element, { width = 296, height = 214, count = 13 } = {}) =>
  frames(count, (t) => {
    const energy = new Energy(width, height, width / 2, height - 34);
    const up = lerp(-4, -58, smooth(0, 0.5, t));
    const light = smooth(0, 0.18, t) * (1 - smooth(0.62, 1, t));
    const radius = lerp(24, 40, smooth(0, 0.4, t));
    energy.add((x, y) => {
      const dy = y - up;
      const far = Math.hypot(x, dy);
      const around = Math.atan2(dy, x);
      const low = 1 - smooth(-6, 14, y - 6);
      if (low <= 0) return 0;
      const disc = far < radius ? 0.75 + 0.3 * noise(x * 0.1 + 40, dy * 0.1 + 40, t * 3) : 0;
      const edge = gauss(far - radius, 2) * 1.4;
      const long = (n, turn) => Math.max(0, Math.cos((around + turn) * n)) ** 9;
      const reach = clamp(1 - (far - radius) / (width * 0.46 - radius));
      const ray =
        far > radius ? (long(7, t * 0.5) * 1.1 + long(9, -t * 0.4) * 0.6) * reach ** 1.1 : 0;
      const ringed = gauss(far - radius * 1.5, 1.3) * 0.7;
      return (
        (disc + edge + ray + ringed + (far > radius ? 0.5 * Math.exp((radius - far) / 13) : 0)) *
        light *
        low
      );
    });
    return energy.toPicture(element, { dither: 1.1 });
  });

export const buildSageVfx = () => ({
  // Stillfist
  ...eight('palm-gust', 28, (a) => gust('jade', a)),
  ...eight('kick-arc', 28, (a) =>
    sweep('jade', a, [96, -88], { radius: 60, thick: 20, size: 132, seed: 6 }),
  ),
  'willow-wheel': [wheel('jade', { radius: 68, thick: 28, count: 6, arms: 2 }), 28, MIDDLE],
  'jade-palm': [palm('jade'), 20, [0.5, 0.6]],
  'jade-burst': [explosion('jade', { size: 160, count: 10, seed: 23 }), 22, [0.5, 0.6]],
  'jade-ring': [ring('jade', { width: 216, count: 9 }), 20, MIDDLE],
  'jade-spark': [impact('jade', { size: 76, count: 6, seed: 5, rays: 8 }), 24, MIDDLE],
  'jade-sigil': [sigil('jade', { radius: 52 }), 22, MIDDLE],
  'jade-cracks': [cracks('jade', { width: 190, height: 88, count: 8, seed: 8 }), 9, [0.5, 0.42]],
  'temple-bell': [bell('jade'), 14, [0.5, 140 / 164]],
  'guard-open': [openGuard('fang'), 9, [0.5, 1]],
  ...aura('still-breath', {
    ground: wards('jade', { radius: 42, points: 8, skip: 2, count: 10 }),
    back: ribbons('jade', 'back'),
    front: ribbons('jade', 'front'),
    wide: AROUND,
  }),
  // Starsage
  ...turned('shot-star-seed', 12, (a) => bolt('astral', a, { ball: 5, tail: 26, star: true })),
  ...turned('shot-three-comets', 14, (a) =>
    bolt('astral', a, { ball: 8, tail: 50, star: true, seed: 5 }),
  ),
  'seed-burst': [explosion('astral', { size: 104, count: 8, seed: 14 }), 24, [0.5, 0.6]],
  'comet-burst': [explosion('astral', { size: 164, count: 10, seed: 19 }), 22, [0.5, 0.6]],
  'astral-ring': [ring('astral', { width: 220, count: 8 }), 20, MIDDLE],
  'astral-spark': [impact('astral', { size: 76, count: 6, seed: 11, rays: 10 }), 24, MIDDLE],
  'astral-sigil': [sigil('astral', { radius: 54 }), 22, MIDDLE],
  'night-sigil': [sigil('astral', { radius: 118, count: 9 }), 14, MIDDLE],
  'well-field': [well('astral'), 14, MIDDLE],
  'storm-field': [tide('astral', { radius: 104 }), 10, MIDDLE],
  'storm-cloud': [thunderhead('astral'), 9, [0.5, 0.56]],
  ...Object.fromEntries(
    [3, 8, 14].map((seed, n) => [
      `storm-bolt-${n}`,
      [lightning('storm', seed, { width: 96, height: 176, count: 6 }), 20, [0.5, 160 / 176]],
    ]),
  ),
  'night-field': [night('astral'), 7, MIDDLE],
  'night-star': [
    fallingStar('astral', { size: 132, count: 4, radius: 13, room: 24 }),
    16,
    [95 / 132, 95 / 132],
  ],
  ...aura('star-chart', {
    ground: wards('astral', { radius: 44, points: 12, skip: 5, count: 10 }),
    back: orbits('astral', 'back'),
    front: orbits('astral', 'front'),
    wide: AROUND,
  }),
  // Dawnkeeper
  ...turned('shot-wick-light', 12, (a) => bolt('pearl', a, { ball: 5, tail: 24, seed: 9 })),
  'shot-halo-toss': [thrownHalo('pearl'), 18, MIDDLE],
  'pearl-ring': [ring('pearl', { width: 280, count: 10 }), 20, MIDDLE],
  'pearl-spark': [impact('pearl', { size: 76, count: 6, seed: 17, rays: 8 }), 24, MIDDLE],
  'pearl-sigil': [sigil('pearl', { radius: 54 }), 22, MIDDLE],
  'pearl-pillar': [pillar('pearl', { width: 74, height: 180, count: 10 }), 17, [0.5, 158 / 180]],
  'wings-close': [
    greatWings('pearl', { width: 212, count: 11, open: [0.8, 0] }),
    15,
    [0.5, 136 / 158],
  ],
  'wings-open': [
    greatWings('pearl', { width: 292, count: 13, open: [0, 1] }),
    13,
    [0.5, 136 / 158],
  ],
  'song-note': [[songNote('gold')], 1, MIDDLE],
  sunrise: [sunrise('gold'), 13, [0.5, 180 / 214]],
  'telling-field': [wards('pearl', { radius: 78, points: 8, skip: 3, count: 10 }), 8, MIDDLE],
  ...aura('feather-ward', {
    ground: wards('pearl', { radius: 42, points: 6, skip: 2, count: 10 }),
    back: feathers('pearl', 'back'),
    front: feathers('pearl', 'front'),
    wide: AROUND,
  }),
  ...aura('morning-hymn', {
    ground: sunburst('gold', { radius: 46, points: 16 }),
    back: notes('gold', 'back'),
    front: notes('gold', 'front'),
    wide: AROUND,
  }),
  ...aura('second-morning', {
    ground: sunburst('pearl', { radius: 48 }),
    back: halo('gold'),
    front: wisps('gold', 'front', { count: 16, many: 4 }),
    wide: AROUND,
  }),
});
