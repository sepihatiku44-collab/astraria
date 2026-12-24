// Paints the ground, the water and the things of the maps: npm run world. See docs/asset-pipeline.md
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { encodePng } from '../assets-source/render/picture.mjs';
import { paintGround, paintWater } from '../assets-source/world/ground.mjs';
import { PROPS } from '../assets-source/world/props.mjs';
import { saveAtlas } from './save-atlas.mjs';

/** Half width, half height and place of the shadow on the ground. */
const SHADOWS = {
  'cottage-coral': [66, 26, 8, -14],
  'cottage-teal': [66, 26, 8, -14],
  'lumen-well': [48, 21, 3, 2],
  'tree-round': [34, 15, 5, -2],
  'tree-blossom': [34, 15, 5, -2],
  palm: [26, 10, 8, 0],
  bush: [21, 8, 2, -2],
  crate: [18, 9, 3, -5],
  barrel: [14, 7, 3, -4],
  lamp: [9, 4, 2, 0],
  stall: [42, 14, 4, -6],
  signpost: [12, 5, 3, 0],
  fence: [19, 4, 2, 1],
  rock: [23, 10, 3, -4],
  bollard: [8, 4, 2, 0],
  'garden-gate': [18, 44, 4, -30],
  windmill: [48, 22, 8, -8],
  'hay-bale': [26, 11, 4, -4],
  'old-stone': [18, 8, 3, 0],
};

const folder = 'apps/web/src/assets/world';
mkdirSync(folder, { recursive: true });
const save = (name, picture) => {
  const file = encodePng(picture);
  writeFileSync(`${folder}/${name}.png`, file);
  console.log(`${name}: ${picture.width}×${picture.height}, ${Math.round(file.length / 1024)} KB`);
};
for (const id of ['sunhaven-port', 'clovermeadow']) {
  const map = JSON.parse(readFileSync(`packages/content/src/maps/${id}.json`, 'utf8'));
  save(id, paintGround(map, SHADOWS));
}
save('water', paintWater());
const sprites = Object.entries(PROPS).map(([id, prop]) => ({ id: `prop-${id}`, ...prop }));
saveAtlas({ id: 'props', source: 'assets-source/world/props.mjs', sprites, width: 512 });
