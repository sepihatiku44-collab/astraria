import type Phaser from 'phaser';
import type { Pose } from './actor-poses';
import { frameOf, gamePicture } from './pictures';

/** After a freeze the picture glides back to the real position within about this time. */
const CATCH_UP_MS = 45;
/** Further away than this is a respawn, not a step: jump there at once. */
const TELEPORT_DISTANCE = 80;

/**
 * The picture of one actor. It can stand still for a moment while the simulation runs on: that is
 * the hit stop, and the rules never know about it.
 */
export class ActorView {
  readonly sprite: Phaser.GameObjects.Sprite;
  /** Where the picture is, which can differ from the simulation for a moment. */
  x: number;
  y: number;
  private offsetX = 0;
  private offsetY = 0;
  private frozenMs = 0;
  private flashMs = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, pose: Pose, depth: number) {
    const picture = gamePicture(pose.spriteId);
    this.x = x;
    this.y = y;
    this.sprite = scene.add.sprite(x, y, picture.texture, frameOf(picture, pose.frame));
    this.sprite.setDepth(depth);
  }

  freeze(ms: number) {
    this.frozenMs = Math.max(this.frozenMs, ms);
  }

  flash(ms: number) {
    this.flashMs = ms;
    this.sprite.setTintFill(0xffffff);
  }

  update(x: number, y: number, facing: -1 | 1, pose: Pose, deltaMs: number) {
    if (this.flashMs > 0) {
      this.flashMs -= deltaMs;
      if (this.flashMs <= 0) this.sprite.clearTint();
    }
    const far = Math.hypot(x - this.x, y - this.y) > TELEPORT_DISTANCE;
    if (this.frozenMs > 0 && !far) {
      this.frozenMs -= deltaMs;
      this.offsetX = this.x - x;
      this.offsetY = this.y - y;
      return;
    }
    const keep = far ? 0 : Math.exp(-deltaMs / CATCH_UP_MS);
    this.offsetX *= keep;
    this.offsetY *= keep;
    this.x = x + this.offsetX;
    this.y = y + this.offsetY;

    const picture = gamePicture(pose.spriteId);
    this.sprite
      .setTexture(picture.texture, frameOf(picture, pose.frame))
      .setOrigin(picture.pivot.x, picture.pivot.y)
      .setFlipX(facing === -1)
      .setPosition(Math.round(this.x), Math.round(this.y));
  }

  destroy() {
    this.sprite.destroy();
  }
}
