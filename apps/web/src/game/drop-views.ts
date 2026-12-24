import { DROP_LIFE_MS, DROP_REST_MS, type Drop } from '@aetheria/game-rules';
import type Phaser from 'phaser';
import { addShadow } from './actor-view';
import { standingDepth } from './depth';
import { frameOf, gamePicture } from './pictures';

/** In its last moments it blinks. */
const BLINKS_FROM_MS = DROP_LIFE_MS - 6000;

/** What lies on the ground and can be taken. */
export class DropViews {
  private readonly shown = new Map<
    number,
    { image: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }
  >();

  constructor(private readonly scene: Phaser.Scene) {}

  draw(drops: readonly Drop[], timeMs: number, calm: boolean) {
    const there = new Set(drops.map(({ id }) => id));
    for (const [id, { image, shadow }] of this.shown) {
      if (there.has(id)) continue;
      image.destroy();
      shadow.destroy();
      this.shown.delete(id);
    }
    for (const { id, itemId, position, ageMs } of drops) {
      let view = this.shown.get(id);
      if (!view) {
        const picture = gamePicture(`item-${itemId ?? 'coin'}`);
        const image = this.scene.add.image(0, 0, picture.texture, frameOf(picture));
        view = { image, shadow: addShadow(this.scene).setScale(0.6) };
        this.shown.set(id, view);
      }
      const [x, y] = [Math.round(position.x), Math.round(position.y)];
      const falling = Math.min(1, ageMs / DROP_REST_MS);
      const float = calm ? 0 : Math.sin(timeMs / 320 + id) * 2;
      const height = falling < 1 ? 26 * Math.sin(Math.PI * falling) : 2 + float;
      const visible = ageMs < BLINKS_FROM_MS || Math.floor(ageMs / 200) % 2 === 0;
      view.image
        .setPosition(x, Math.round(y - 8 - height))
        .setDepth(standingDepth(y))
        .setAlpha(visible ? 1 : 0.35);
      view.shadow.setPosition(x, y);
    }
  }
}
