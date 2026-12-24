import type Phaser from 'phaser';
import { heroRig } from '@aetheria/content';
import { standingDepth } from './depth';

const SIZE = { width: 128, height: 116 };
const LIFE_MS = 300;
const COUNT = 5;

/** Pale copies of the hero that stay behind for a moment, for a dash. */
export class Ghosts {
  private readonly pool: { picture: Phaser.GameObjects.RenderTexture; leftMs: number }[] = [];
  private next = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  /** layers: the pictures of the hero as they are now. x, y = the feet. */
  leave(layers: readonly Phaser.GameObjects.Image[], x: number, y: number, tint: number) {
    const index = this.next++ % COUNT;
    const ghost = (this.pool[index] ??= {
      picture: this.scene.add
        .renderTexture(0, 0, SIZE.width, SIZE.height)
        .setOrigin(heroRig.pivot.x, heroRig.pivot.y),
      leftMs: 0,
    });
    const { picture } = ghost;
    picture.clear();
    for (const layer of layers) {
      picture.draw(layer, SIZE.width * heroRig.pivot.x, SIZE.height * heroRig.pivot.y);
    }
    picture
      .setTintFill(tint)
      .setPosition(x, y)
      .setDepth(standingDepth(y) - 1)
      .setVisible(true);
    ghost.leftMs = LIFE_MS;
  }

  destroy() {
    for (const { picture } of this.pool) picture.destroy();
  }

  clear() {
    for (const { picture } of this.pool) picture.setVisible(false);
  }

  update(deltaMs: number, opacity: number) {
    for (const ghost of this.pool) {
      if (!ghost.picture.visible) continue;
      ghost.leftMs -= deltaMs;
      if (ghost.leftMs <= 0) ghost.picture.setVisible(false);
      else ghost.picture.setAlpha((ghost.leftMs / LIFE_MS) * 0.55 * opacity);
    }
  }
}
