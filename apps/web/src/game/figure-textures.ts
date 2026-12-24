import type { Appearance } from '@aetheria/shared';
import type Phaser from 'phaser';
import { dye, dyeKey, type FigurePart } from './dyes';
import { atlasOf } from './pictures';

/** So many dyed pictures stay in memory although nobody wears them. */
const KEPT = 6;

/**
 * The pictures of bodies, faces and hair in the colours that players chose. Those with the same
 * colours share one, and old ones are thrown away.
 */
export class FigureTextures {
  /** From the one that was free for the longest time to the newest. */
  private readonly users = new Map<string, number>();

  constructor(private readonly scene: Phaser.Scene) {}

  /** Returns the key of the texture. Give it back with release(). */
  take(atlasId: string, part: FigurePart, look: Appearance): string {
    const colours = dyeKey(part, look);
    if (colours === null) return atlasId;
    const key = `${atlasId}@${colours}`;
    if (!this.scene.textures.exists(key) && !this.paint(key, atlasId, part, look)) return atlasId;
    this.users.set(key, (this.users.get(key) ?? 0) + 1);
    return key;
  }

  release(key: string) {
    const count = this.users.get(key);
    if (count === undefined) return;
    this.users.delete(key);
    this.users.set(key, count - 1);
    const free = [...this.users].filter(([, users]) => users === 0);
    for (const [old] of free.slice(0, Math.max(0, free.length - KEPT))) {
      this.users.delete(old);
      this.scene.textures.remove(old);
    }
  }

  private paint(key: string, atlasId: string, part: FigurePart, look: Appearance): boolean {
    const { textures } = this.scene;
    const atlas = atlasOf(atlasId);
    if (!atlas || !textures.exists(atlasId)) return false;
    const source = textures.get(atlasId).getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return false;
    context.drawImage(source, 0, 0);
    const picture = context.getImageData(0, 0, canvas.width, canvas.height);
    dye(picture.data, part, look);
    context.putImageData(picture, 0, 0);
    // Phaser takes a canvas here too, only its types do not say so
    textures.addAtlas(key, canvas as unknown as HTMLImageElement, atlas);
    return true;
  }
}
