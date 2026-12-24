// Draws everyone who walks or hops: npm run characters. See docs/asset-pipeline.md
import * as pella from '../assets-source/chibi/pella.mjs';
import * as puff from '../assets-source/chibi/puddle-puff.mjs';
import {
  DIRECTIONS,
  drawChibi,
  FOOT_X,
  FOOT_Y,
  HEIGHT,
  WIDTH,
} from '../assets-source/chibi/rig.mjs';
import * as squire from '../assets-source/chibi/squire.mjs';
import { saveAtlas } from './save-atlas.mjs';

const only = process.argv[2];
const pivot = [FOOT_X / WIDTH, FOOT_Y / HEIGHT];

for (const figure of [squire, pella, puff]) {
  if (only && only !== figure.id) continue;
  const sprites = Object.entries(figure.clips).flatMap(([name, clip]) =>
    DIRECTIONS.map((direction) => ({
      id: `${figure.id}-${name}-${direction}`,
      frameRate: clip.frameRate ?? (clip.count > 1 ? 12 : null),
      pivot,
      frames: Array.from({ length: clip.count }, (_, i) =>
        clip.draw ? clip.draw(direction, i) : drawChibi(figure, direction, clip.pose(i)),
      ),
    })),
  );
  saveAtlas({
    id: figure.id,
    source: `assets-source/chibi/${figure.id === 'harbor-guide' ? 'pella' : figure.id}.mjs`,
    sprites,
    width: 1024,
  });
}
