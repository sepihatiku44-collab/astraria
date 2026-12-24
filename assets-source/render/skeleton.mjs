// The body that all heroes share: bones, movement between key poses, and cloth that swings.
// Everyone faces right. x goes forward, y goes down, 0,0 is the ground between the feet.

const rad = (degrees) => (degrees * Math.PI) / 180;
export const add = ([ax, ay], [bx, by]) => [ax + bx, ay + by];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** 0 = forward, 90 = down, -90 = up. */
export const polar = (angle, distance) => [
  Math.cos(rad(angle)) * distance,
  Math.sin(rad(angle)) * distance,
];
/** From body coordinates to the picture: u goes to the side, v goes along the direction. */
export const local = (origin, angle) => {
  const [cos, sin] = [Math.cos(rad(angle)), Math.sin(rad(angle))];
  return (u, v) => [origin[0] + u * cos - v * sin, origin[1] + u * sin + v * cos];
};

/** Lengths in pixels. A grown body, about four and a half heads. */
export const BONES = { thigh: 14, shin: 13.5, torso: 16.5, upperArm: 9.5, foreArm: 9, neck: 3 };

/** The joint between two bones that reach from a to b. side: which way it bends. */
function bend(a, b, first, second, side) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const reach = Math.min(Math.hypot(dx, dy), first + second - 0.01);
  const along = (first * first - second * second + reach * reach) / (2 * reach || 1);
  const off = Math.sqrt(Math.max(0, first * first - along * along)) * side;
  const [ux, uy] = [dx / (reach || 1), dy / (reach || 1)];
  return [a[0] + ux * along - uy * off, a[1] + uy * along + ux * off];
}

/**
 * hip: [x, y] of the middle of the hips. lean: the upper body, 0 = upright, more = forward.
 * near / far: the arm on our side and the one behind the body: [angle, reach 0 to 1, bend].
 * nearFoot / farFoot: [x, y, angle] of the ankle. weapon, other: angle of what the hands hold.
 * pull: how far a bow is drawn, 0 to 1. rise: pixels above the ground. wind: moves cloth and hair.
 */
export const REST = {
  hip: [0, -30],
  lean: 4,
  head: 0,
  near: [105, 0.8, 1],
  far: [60, 0.7, 1],
  nearFoot: [-5, -3, 0],
  farFoot: [6, -3, 0],
  weapon: 60,
  other: 0,
  pull: 0,
  rise: 0,
  wind: [0, 0],
};

export function solve(pose) {
  const { hip, lean } = pose;
  const up = lean - 90;
  const neck = add(hip, polar(up, BONES.torso));
  const spine = local(hip, lean);
  // Turned a little towards us: the near shoulder is further back
  const nearShoulder = add(neck, polar(lean + 180, 4.6));
  const farShoulder = add(neck, polar(lean, 4.2));
  nearShoulder[1] += 2;
  farShoulder[1] += 1.6;
  const arm = (shoulder, [angle, reach, side]) => {
    const hand = add(shoulder, polar(angle, reach * (BONES.upperArm + BONES.foreArm)));
    const elbow = bend(shoulder, hand, BONES.upperArm, BONES.foreArm, side);
    return { shoulder, elbow, hand };
  };
  const leg = (root, [x, y, angle]) => {
    const ankle = [x, y];
    return { root, knee: bend(root, ankle, BONES.thigh, BONES.shin, -1), ankle, angle };
  };
  return {
    pose,
    hip,
    neck,
    spine,
    head: add(neck, polar(up + pose.head * 0.5, BONES.neck)),
    headAngle: lean * 0.35 + pose.head,
    near: arm(nearShoulder, pose.near),
    far: arm(farShoulder, pose.far),
    nearLeg: leg(add(hip, polar(lean + 180, 2.2)), pose.nearFoot),
    farLeg: leg(add(hip, polar(lean, 2.4)), pose.farFoot),
  };
}

const EASE = {
  linear: (t) => t,
  /** Starts fast and settles: a blow. */
  out: (t) => 1 - (1 - t) ** 3,
  /** Starts slowly: gathering strength. */
  in: (t) => t * t,
  both: (t) => t * t * (3 - 2 * t),
};

const blend = (a, b, t) =>
  Array.isArray(a) ? a.map((value, i) => blend(value, b[i], t)) : a + (b - a) * t;

/**
 * keys: [time, changes, ease][]. Each pose keeps what the one before it had. ease says how the
 * movement TO this pose goes.
 */
export function poseAt(keys, time, base = REST) {
  let from = null;
  let pose = base;
  for (const [at, changes, ease = 'both'] of keys) {
    const next = { ...pose, ...changes };
    if (at >= time) {
      if (!from || at === from.at) return next;
      const t = EASE[ease]((time - from.at) / (at - from.at));
      const names = Object.keys(REST);
      return Object.fromEntries(names.map((name) => [name, blend(pose[name], next[name], t)]));
    }
    pose = next;
    from = { at };
  }
  return pose;
}

/** Cloth and hair: points on a string that follow the body and swing. */
export function createChain({ count, length, stiff = 0.2, gravity = 1, drag = 0.86, rest = 90 }) {
  let points = null;
  const step = length / count;
  return (anchor, angle, wind, repeats = 1) => {
    if (!points) {
      points = Array.from({ length: count + 1 }, (_, i) => {
        const place = add(anchor, polar(rest + angle, i * step));
        return { place, before: place };
      });
    }
    for (let n = 0; n < repeats; n++) {
      points.forEach((point, i) => {
        const speed = [0, 1].map((k) => (point.place[k] - point.before[k]) * drag);
        point.before = point.place;
        point.place = add(add(point.place, speed), [wind[0] * 0.3, gravity * 0.3 + wind[1] * 0.3]);
        // Hair and thick cloth want to go back to their own shape, most of all near the root
        const shape = add(anchor, polar(rest + angle, i * step));
        point.place = mix(point.place, shape, stiff * (1 - i / (count + 1)));
      });
      for (let round = 0; round < 6; round++) {
        points[0].place = anchor;
        for (let i = 1; i <= count; i++) {
          const [a, b] = [points[i - 1].place, points[i].place];
          const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          points[i].place = mix(a, b, step / far);
        }
      }
    }
    return points.map(({ place }) => place);
  };
}
