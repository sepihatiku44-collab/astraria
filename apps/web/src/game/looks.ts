import type { Appearance } from '@astraria/shared';
import type Phaser from 'phaser';
import paintList from '../assets/marks/paints.json';
import { changesFor, recolour, type PaintList } from './recolour';

/** One red value for each pixel of a hero: which paint it is made of. Loaded when needed. */
const markUrls = import.meta.glob<string>('../assets/marks/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
export const paints = paintList as unknown as PaintList;

const images = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string): Promise<HTMLImageElement> {
  const known = images.get(url);
  if (known) return known;
  const image = new Image();
  image.src = url;
  const loading = image.decode().then(() => image);
  loading.catch(() => images.delete(url)); // the next try may work
  images.set(url, loading);
  return loading;
}
export function loadMarks(atlasId: string): Promise<HTMLImageElement> {
  const url = markUrls[`../assets/marks/${atlasId}.png`];
  return url ? loadImage(url) : Promise.reject(new Error(`No marks for "${atlasId}"`));
}

/** A part of a picture, painted in the colours of the player. */
export function paint(
  source: CanvasImageSource,
  marks: CanvasImageSource,
  [x, y, width, height]: readonly [number, number, number, number],
  classId: string,
  look: Appearance,
): HTMLCanvasElement {
  const pixelsOf = (picture: CanvasImageSource) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot draw');
    context.drawImage(picture, -x, -y);
    return { canvas, context, data: context.getImageData(0, 0, width, height) };
  };
  const picture = pixelsOf(source);
  recolour(picture.data.data, pixelsOf(marks).data.data, changesFor(classId, look, paints));
  picture.context.putImageData(picture.data, 0, 0);
  return picture.canvas;
}

/** Gives heroes in the game other colours. It paints their atlas once, not every frame. */
export class HeroLooks {
  private readonly originals = new Map<string, HTMLImageElement>();
  /** What was asked for last, so a slow answer does not undo a newer choice. */
  private readonly wanted = new Map<string, string>();

  constructor(private readonly textures: Phaser.Textures.TextureManager) {}

  /** null = the colours of the character sheet. */
  async wear(classId: string, look: Appearance | null): Promise<void> {
    const id = `hero-${classId}`;
    const key = look && changesFor(classId, look, paints).size > 0 ? JSON.stringify(look) : '';
    if ((this.wanted.get(id) ?? '') === key) return;
    this.wanted.set(id, key);
    const source = this.textures.get(id).source[0];
    if (!source) return;
    const original = this.originals.get(id) ?? (source.image as HTMLImageElement);
    this.originals.set(id, original);
    const { width, height } = original;
    const marks = key ? await loadMarks(id) : null;
    if (this.wanted.get(id) !== key) return;

    let canvas: HTMLCanvasElement;
    if (look && marks) canvas = paint(original, marks, [0, 0, width, height], classId, look);
    else {
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d')?.drawImage(original, 0, 0);
    }
    // The same texture with new pixels: sprites that use it need no change
    source.image = canvas;
    source.isCanvas = true;
    source.update();
  }

  /** Everyone as on the character sheets. */
  async reset(): Promise<void> {
    await Promise.all(
      [...this.wanted.keys()].map((id) => this.wear(id.replace('hero-', ''), null)),
    );
  }
}
