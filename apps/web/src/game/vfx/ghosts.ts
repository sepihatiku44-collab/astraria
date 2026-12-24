import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import { takeFree } from './pool';
import type { VfxQuality } from './quality';

const GHOST_MS = 260;

interface Ghost {
  sprite: Phaser.GameObjects.Image;
  ageMs: number;
}

/** Fading copies in one colour, for something very fast. */
export class Ghosts {
  private readonly pool: Ghost[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly quality: () => VfxQuality,
  ) {}

  add(source: Phaser.GameObjects.Sprite, color: number) {
    const ghost = takeFree(this.pool, this.quality().maxGhosts, () => {
      const sprite = this.scene.add.image(0, 0, source.texture);
      return { sprite: sprite.setDepth(DEPTH.ghost), ageMs: 0 };
    });
    if (!ghost) return;
    ghost.ageMs = 0;
    ghost.sprite
      .setTexture(source.texture.key, source.frame.name)
      .setOrigin(source.originX, source.originY)
      .setPosition(source.x, source.y)
      .setFlipX(source.flipX)
      .setTintFill(color)
      .setVisible(true);
  }

  clear() {
    for (const { sprite } of this.pool) sprite.setVisible(false);
  }

  update(deltaMs: number) {
    for (const ghost of this.pool) {
      if (!ghost.sprite.visible) continue;
      ghost.ageMs += deltaMs;
      ghost.sprite.setAlpha(Math.max(0, 0.6 * (1 - ghost.ageMs / GHOST_MS)));
      if (ghost.ageMs >= GHOST_MS) ghost.sprite.setVisible(false);
    }
  }
}
