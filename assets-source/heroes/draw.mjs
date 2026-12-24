import { Painter } from '../render/paint.mjs';
import { Picture } from '../render/picture.mjs';
import { poseAt, REST, solve } from '../render/skeleton.mjs';
import { CLIPS } from './clips.mjs';
import { BODY_SIZE } from './proportions.mjs';

/** Class IDs of the game, and who shows them. */
export const HEROES = {
  warrior: 'vanguard',
  mage: 'arcanist',
  assassin: 'blade-dancer',
  archer: 'ranger',
  priest: 'bloom-priest',
};

export async function loadHero(classId) {
  const name = HEROES[classId];
  return { figure: await import(`./${name}.mjs`), clips: CLIPS[name] };
}

/** Every frame has this size, with the feet at this place. The atlas leaves empty borders out. */
export const [WIDTH, HEIGHT, FOOT_X, FOOT_Y] = [200, 170, 90, 140];
/** Steps of the swinging cloth for each frame. */
const CLOTH_STEPS = 3;

/** The time of each frame. Attacks have three parts, and every part has its own pace. */
function frameTimes({ frames, ms, loop }) {
  if (!Array.isArray(frames)) {
    const last = loop ? frames : Math.max(1, frames - 1);
    return Array.from({ length: frames }, (_, i) => i / last);
  }
  let start = 0;
  return frames.flatMap((count, part) => {
    const from = start;
    start += ms[part];
    return Array.from({ length: count }, (_, i) => from + ((i + 0.5) / count) * ms[part]);
  });
}

/** All frames of one clip. */
export function drawClip(hero, clip) {
  const times = frameTimes(clip);
  const poses = times.map((time) =>
    clip.pose ? { ...REST, ...clip.base, ...clip.pose(time) } : poseAt(clip.keys, time, REST),
  );
  const cloth = hero.createCloth();
  const swing = (pose, steps) => {
    const bones = solve(pose);
    return { bones, cloth: hero.swing(cloth, bones, pose.wind, steps) };
  };
  swing(poses[0], 40); // the cloth hangs still at first
  // A cycle must go on from its end: the cloth runs through it twice before it is drawn
  if (clip.loop) for (const pose of [...poses, ...poses]) swing(pose, CLOTH_STEPS);
  return poses.map((pose, index) => {
    const { bones, cloth: shape } = swing(pose, CLOTH_STEPS);
    const { expression: face } = clip;
    const expression = typeof face === 'function' ? face(index) : face;
    const painter = new Painter(WIDTH, HEIGHT, FOOT_X, FOOT_Y - Math.round(pose.rise));
    painter.zoom(BODY_SIZE, [0, 0], () => hero.draw(painter, bones, shape, { expression }));
    const picture = painter.outline();
    return clip.flips?.includes(index) ? mirror(picture) : picture;
  });
}

/** Mirrors around the feet, for a turn. */
function mirror(picture) {
  const out = new Picture(picture.width, picture.height);
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      const from = 2 * FOOT_X - 1 - x;
      if (from < 0 || from >= picture.width) continue;
      const at = (y * picture.width + from) * 4;
      const mark = picture.marks[at / 4];
      out.set(x, y, picture.data.subarray(at, at + 3), picture.data[at + 3], mark);
    }
  }
  return out;
}
