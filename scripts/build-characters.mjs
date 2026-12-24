// Draws everyone who walks or hops: npm run art:characters. See docs/asset-pipeline.md
// With a name it draws only that atlas: npm run art:characters -- tide-helm
import { FOOT_X, FOOT_Y, HEIGHT, WIDTH } from '../assets-source/creatures/view.mjs';
import * as boar from '../assets-source/creatures/mossback-boar.mjs';
import * as puff from '../assets-source/creatures/puddle-puff.mjs';
import { clips } from '../assets-source/hero/clips.mjs';
import { drawGear, figureLayers, gearIds } from '../assets-source/hero/layers.mjs';
import { drawPella } from '../assets-source/hero/pella.mjs';
import * as rig from '../assets-source/hero/rig.mjs';
import { saveAtlas } from './save-atlas.mjs';

const only = process.argv[2];
const wanted = (id) => !only || only === id;
const { DIRECTIONS } = rig;
const heroPivot = [rig.FOOT_X / rig.WIDTH, rig.FOOT_Y / rig.HEIGHT];
const heroClips = [
  ...['idle', 'walk', 'swing', 'crescent', 'bash', 'brace', 'rally', 'nova', 'dash'],
  ...['hurt', 'defeated'],
];

/** All frames of a clip in all directions. draw(direction, i) → Picture */
const sprites = (id, name, { count, frameRate }, pivot, draw) =>
  DIRECTIONS.map((direction) => ({
    id: `${id}-${name}-${direction}`,
    frameRate: frameRate ?? (count > 1 ? 12 : null),
    pivot,
    frames: Array.from({ length: count }, (_, i) => draw(direction, i)),
  }));
/** One layer of the hero. draw(direction, pose) → Picture, or nothing where it is not seen. */
const layer = (id, draw) =>
  heroClips.flatMap((name) =>
    sprites(id, name, clips[name], heroPivot, (direction, i) => {
      const picture = draw(direction, clips[name].pose(i));
      return picture ?? new rig.Picture(rig.WIDTH, rig.HEIGHT);
    }),
  );

for (const { id, clips: own } of [puff, boar].filter((creature) => wanted(creature.id))) {
  saveAtlas({
    id,
    source: `assets-source/creatures/${id}.mjs`,
    sprites: Object.entries(own).flatMap(([name, clip]) =>
      sprites(id, name, clip, [FOOT_X / WIDTH, FOOT_Y / HEIGHT], clip.draw),
    ),
    width: 1024,
  });
}
if (wanted('harbor-guide')) {
  saveAtlas({
    id: 'harbor-guide',
    source: 'assets-source/hero/pella.mjs',
    sprites: ['idle', 'talk'].flatMap((name) =>
      sprites('harbor-guide', name, clips[name], heroPivot, (direction, i) =>
        drawPella(direction, clips[name].pose(i)),
      ),
    ),
    width: 1024,
  });
}
if (wanted('hero')) {
  saveAtlas({
    id: 'hero',
    source: 'assets-source/hero/figure.mjs',
    rig: 'hero',
    sprites: Object.entries(figureLayers).flatMap(([id, draw]) => layer(id, draw)),
    layers: Object.keys(figureLayers),
    width: 1024,
  });
}
for (const id of gearIds.filter(wanted)) {
  // Both layers come from one drawing, so each is drawn once and kept for the other
  const drawn = new Map();
  const side = (name) => (direction, pose) => {
    const key = `${direction} ${JSON.stringify(pose)}`;
    if (!drawn.has(key)) drawn.set(key, drawGear(id, direction, pose));
    return drawn.get(key)[name];
  };
  const both = ['front', 'back'].map((name) => [
    `${id}-${name}`,
    layer(`${id}-${name}`, side(name)),
  ]);
  // Most things have nothing behind the body
  const seen = both.filter(([, all]) => all.some(({ frames }) => frames.some((p) => p.bounds())));
  saveAtlas({
    id,
    source: 'assets-source/hero/gear',
    rig: 'hero',
    sprites: seen.flatMap(([, all]) => all),
    layers: seen.map(([name]) => name),
    width: 512,
  });
}
