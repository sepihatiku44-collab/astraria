import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { encodePng, packAtlas } from '../assets-source/render/picture.mjs';

const PICTURES = 'apps/web/src/assets/atlases';
const MANIFESTS = 'packages/content/src/assets/atlases';

/**
 * Writes one atlas: the picture and the places of its frames for the game, and the manifest for the
 * content package. sprites: { id, frames: Picture[], frameRate, pivot: [x, y] }[]
 * The layers of a rig all have the same clips, so their manifest has only the names of the layers.
 */
export function saveAtlas({ id, source, sprites, rig, layers, width }) {
  const isGear = rig !== undefined && id !== rig;
  const frames = sprites.flatMap((sprite) =>
    sprite.frames.map((picture, i) => [`${sprite.id}_${i}`, picture]),
  );
  const { atlas, data } = packAtlas(frames, width);
  const file = encodePng(atlas);
  const pictures = isGear ? `${PICTURES}/gear` : PICTURES;
  for (const path of [pictures, MANIFESTS]) mkdirSync(path, { recursive: true });
  writeFileSync(`${pictures}/${id}.png`, file);
  // Short on purpose, it is part of the game's code: x, y, w, h in the atlas, then where that part
  // was in the full picture, and the size of the full picture
  const places = Object.entries(data.frames).map(
    ([name, { frame, spriteSourceSize: at, sourceSize }]) => [
      name,
      [frame.x, frame.y, frame.w, frame.h, at.x, at.y, sourceSize.w, sourceSize.h],
    ],
  );
  const { w, h } = data.meta.size;
  const short = { size: [w, h], frames: Object.fromEntries(places) };
  writeFileSync(`${pictures}/${id}.json`, `${JSON.stringify(short)}\n`);
  const manifest = {
    id,
    version: 1,
    license: { status: 'original', author: 'Aetheria project', source, stage: 'placeholder' },
    ...(rig ? { rig, layers } : { sprites: sprites.map(describe) }),
  };
  if (isGear) addToList(manifest);
  else writeFileSync(`${MANIFESTS}/${id}.json`, `${JSON.stringify(manifest)}\n`);
  const size = `${atlas.width}×${atlas.height}, ${Math.round(file.length / 1024)} KB`;
  console.log(`${id}: ${frames.length} frames, ${size}`);
}

const describe = ({ id, frames, frameRate, pivot: [x, y] }) => ({
  ...{ id, frames: frames.length, frameRate },
  pivot: { x, y },
});

/** All gear shares one file: new gear needs no new import. */
function addToList(manifest) {
  const file = `${MANIFESTS}/gear.json`;
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
  const all = [...old.filter(({ id }) => id !== manifest.id), manifest];
  all.sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(file, `${JSON.stringify(all)}\n`);
}
