import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePng, packAtlas, Picture } from '../assets-source/render/picture.mjs';

/**
 * Writes one atlas: the picture and the places of its frames for the game, and the manifest for the
 * content package.
 */
export function saveAtlas({ id, source, frames, sprites, width, marks = false }) {
  const { atlas, data } = packAtlas(frames, width);
  const file = encodePng(atlas);
  if (marks) saveMarks(id, atlas);
  const pictures = 'apps/web/src/assets/atlases';
  const manifests = 'packages/content/src/assets/atlases';
  for (const folder of [pictures, manifests]) mkdirSync(folder, { recursive: true });
  writeFileSync(`${pictures}/${id}.png`, file);
  // Short on purpose, it is part of the game's code: x, y, w, h in the atlas, then where that part
  // was in the full picture, and the size of the full picture
  const places = Object.entries(data.frames).map(
    ([name, { frame, spriteSourceSize, sourceSize }]) => [
      name,
      [
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        spriteSourceSize.x,
        spriteSourceSize.y,
        sourceSize.w,
        sourceSize.h,
      ],
    ],
  );
  const { w, h } = data.meta.size;
  const short = { size: [w, h], frames: Object.fromEntries(places) };
  writeFileSync(`${pictures}/${id}.json`, `${JSON.stringify(short)}\n`);
  const license = { status: 'original', author: 'Astraria project', source };
  const manifest = { id, version: 1, license, sprites };
  writeFileSync(`${manifests}/${id}.json`, `${JSON.stringify(manifest, null, 1)}\n`);
  const size = `${atlas.width}×${atlas.height}, ${Math.round(file.length / 1024)} KB`;
  console.log(`${id}: ${frames.length} frames, ${size}`);
}

/** A second picture of the same size. The red value of a pixel says which changeable colour it is. */
function saveMarks(id, { width, height, marks }) {
  const picture = new Picture(width, height);
  marks.forEach((mark, at) => picture.data.set([mark, 0, 0, 255], at * 4));
  mkdirSync('apps/web/src/assets/marks', { recursive: true });
  writeFileSync(`apps/web/src/assets/marks/${id}.png`, encodePng(picture));
}
