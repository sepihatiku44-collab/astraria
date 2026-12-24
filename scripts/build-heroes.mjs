// Draws every frame of the heroes and packs them: npm run heroes. See assets-source/README.md
import {
  drawClip,
  FOOT_X,
  FOOT_Y,
  HEIGHT,
  HEROES,
  loadHero,
  WIDTH,
} from '../assets-source/heroes/draw.mjs';
import { writeFileSync } from 'node:fs';
import { paints } from '../assets-source/heroes/materials.mjs';
import { saveAtlas } from './save-atlas.mjs';

/** Frames per second of the clips that repeat. Everything else is stretched to its action. */
const RATES = { idle: 7, run: 16 };

const only = process.argv[2];
for (const classId of Object.keys(HEROES)) {
  if (only && only !== classId) continue;
  const { figure, clips } = await loadHero(classId);
  const frames = [];
  const sprites = [];
  for (const [clip, definition] of Object.entries(clips)) {
    const id = `${classId}-${clip}`;
    const pictures = drawClip(figure, definition);
    frames.push(...pictures.map((picture, i) => [`${id}_${i}`, picture]));
    sprites.push({
      id,
      width: WIDTH,
      height: HEIGHT,
      frames: pictures.map((_, i) => `${id}_${i}`),
      frameRate: pictures.length > 1 ? (RATES[clip] ?? 12) : null,
      pivot: { x: FOOT_X / WIDTH, y: FOOT_Y / HEIGHT },
      phases: Array.isArray(definition.frames) ? definition.frames : null,
      hitboxes: {},
    });
  }
  saveAtlas({
    id: `hero-${classId}`,
    source: 'assets-source/heroes',
    frames,
    sprites,
    width: 1024,
    marks: true,
  });
}

// For the game: which marks belong to the hair, skin, eyes and outfit of each hero
const heroes = {};
for (const classId of Object.keys(HEROES))
  heroes[classId] = (await loadHero(classId)).figure.changeable;
const rounded = Object.entries(paints).map(([name, { first, colours }]) => [
  name,
  { first, colours: colours.map((colour) => colour.map(Math.round)) },
]);
writeFileSync(
  'apps/web/src/assets/marks/paints.json',
  `${JSON.stringify({ paints: Object.fromEntries(rounded), heroes })}\n`,
);
