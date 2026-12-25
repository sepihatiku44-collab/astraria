// Draws everyone who walks or hops: npm run art:characters. See docs/asset-pipeline.md
// With a name it draws only that atlas: npm run art:characters -- tide-helm
import { FOOT_X, FOOT_Y, HEIGHT, WIDTH } from '../assets-source/creatures/view.mjs';
import * as boar from '../assets-source/creatures/mossback-boar.mjs';
import { helpers } from '../assets-source/creatures/helpers.mjs';
import * as puff from '../assets-source/creatures/puddle-puff.mjs';
import { clips } from '../assets-source/hero/clips.mjs';
import {
  drawBody,
  drawFace,
  drawGear,
  drawHair,
  faceIds,
  gearIds,
  hairNames,
} from '../assets-source/hero/layers.mjs';
import { drawPella } from '../assets-source/hero/pella.mjs';
import * as rig from '../assets-source/hero/rig.mjs';
import { saveAtlas } from './save-atlas.mjs';

const only = process.argv[2];
const wanted = (id) => !only || only === id;
const { DIRECTIONS } = rig;
const heroPivot = [rig.FOOT_X / rig.WIDTH, rig.FOOT_Y / rig.HEIGHT];
const heroClips = [
  ...['idle', 'walk', 'swing', 'crescent', 'bash', 'brace', 'rally', 'nova', 'dash'],
  ...['hurt', 'defeated', 'shoot', 'cast', 'cleave', 'twin', 'thrust', 'fists'],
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
for (const { id, size, clips: own } of helpers.filter((helper) => wanted(helper.id))) {
  const [width, height, footX, footY] = size;
  saveAtlas({
    id,
    source: 'assets-source/creatures/helpers.mjs',
    sprites: Object.entries(own).flatMap(([name, clip]) =>
      sprites(id, name, clip, [footX / width, footY / height], clip.draw),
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
/** One atlas with the layers of the rig that are seen at all. */
function saveLayers(id, source, layers) {
  const all = layers.map(([name, draw]) => [name, layer(name, draw)]);
  const seen = all.filter(([, drawn]) =>
    drawn.some(({ frames }) => frames.some((p) => p.bounds())),
  );
  saveAtlas({
    ...{ id, source, rig: 'hero', width: id === 'hero' ? 1024 : 512 },
    sprites: seen.flatMap(([, drawn]) => drawn),
    layers: seen.map(([name]) => name),
  });
}
/** Both layers of a thing come from one drawing, so each is drawn once and kept for the other. */
function sides(name, draw) {
  const drawn = new Map();
  return ['front', 'back'].map((side) => [
    side === 'front' ? name.front : name.back,
    (direction, pose) => {
      const key = `${direction} ${JSON.stringify(pose)}`;
      if (!drawn.has(key)) drawn.set(key, draw(direction, pose));
      return drawn.get(key)[side];
    },
  ]);
}

if (wanted('hero')) saveLayers('hero', 'assets-source/hero/figure.mjs', [['body', drawBody]]);
for (const id of faceIds.filter(wanted))
  saveLayers(id, 'assets-source/hero/looks.mjs', [[id, (...at) => drawFace(id, ...at)]]);
for (const name of hairNames.filter((entry) => wanted(`hair-${entry}`))) {
  const layersOfHair = [false, true].flatMap((pressed) => {
    const front = `hair-${name}${pressed ? '-pressed' : ''}`;
    return sides({ front, back: `${front}-back` }, (...at) => drawHair(name, pressed, ...at));
  });
  saveLayers(`hair-${name}`, 'assets-source/hero/looks.mjs', layersOfHair);
}
for (const id of gearIds.filter(wanted)) {
  const name = { front: `${id}-front`, back: `${id}-back` };
  saveLayers(
    id,
    'assets-source/hero/gear',
    sides(name, (...at) => drawGear(id, ...at)),
  );
}
