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
  });
}
