// Makes the tileset for the Tiled editor, with one small picture for each tile. The game does not
// load these pictures, it uses the atlas. "npm run art" runs this.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

/** sprites = folder with one PNG for each frame of the atlas. */
export function buildTileset(atlasId, sprites) {
  const atlas = JSON.parse(readFileSync(`apps/web/src/assets/${atlasId}.json`, 'utf8'));
  const folder = 'packages/content/src/maps';
  const file = `${folder}/${atlasId}.tileset.json`;
  const pictures = `${atlasId}.pictures`;
  rmSync(`${folder}/${pictures}`, { recursive: true, force: true });
  mkdirSync(`${folder}/${pictures}`);
  // Maps store tile numbers. A picture keeps its number for ever, new pictures get new numbers.
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).tiles : [];
  const numbers = new Map(old.map(({ type, id }) => [type, id]));
  let next = Math.max(-1, ...numbers.values()) + 1;

  const tiles = [];
  for (const [frame, { frame: box }] of Object.entries(atlas.frames)) {
    const animated = /_(\d+)$/.exec(frame);
    const isTile = frame.startsWith('ground_');
    if (animated && animated[1] !== '0' && !isTile) continue; // one picture of an animation is enough
    const type = (animated && !isTile ? frame.slice(0, animated.index) : frame).replaceAll(
      '_',
      '-',
    );
    if (!numbers.has(type)) numbers.set(type, next++);
    copyFileSync(`${sprites}/${frame}.png`, `${folder}/${pictures}/${type}.png`);
    tiles.push({
      id: numbers.get(type),
      type,
      image: `${pictures}/${type}.png`,
      imagewidth: box.w,
      imageheight: box.h,
    });
  }
  tiles.sort((a, b) => a.id - b.id);
  const tileset = {
    type: 'tileset',
    version: '1.8',
    tiledversion: '1.8.2',
    name: atlasId,
    objectalignment: 'bottom',
    tilewidth: Math.max(...tiles.map(({ imagewidth }) => imagewidth)),
    tileheight: Math.max(...tiles.map(({ imageheight }) => imageheight)),
    tilecount: tiles.length,
    columns: 0,
    margin: 0,
    spacing: 0,
    grid: { orientation: 'orthogonal', width: 1, height: 1 },
    tiles,
  };
  writeFileSync(file, `${JSON.stringify(tileset, null, 2)}\n`);
}
