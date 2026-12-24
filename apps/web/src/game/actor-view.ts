import type Phaser from 'phaser';
import { DEPTH, standingDepth } from './depth';
import { frameOf, gamePicture } from './pictures';
import type { Pose } from './poses';

/** Someone who stands on the map: a picture and the soft spot below it. */
export class ActorView {
  readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private pictureId = '';
  private clipMs = 0;
  private flashMs = 0;

  constructor(scene: Phaser.Scene, firstPicture: string) {
    const { texture, pivot } = gamePicture(firstPicture);
    const spot = gamePicture('shadow');
    this.shadow = scene.add.image(0, 0, spot.texture, frameOf(spot)).setDepth(DEPTH.shadow);
    this.sprite = scene.add.image(0, 0, texture).setOrigin(pivot.x, pivot.y);
  }

  /** Turns white for a moment. */
  flash(ms: number) {
    this.flashMs = ms;
  }

  /** x, y = the feet. height = how far above the ground. */
  show(pose: Pose, x: number, y: number, deltaMs: number, height = 0, alpha = 1) {
    // Turning goes on with the same step, another clip begins at its start
    const clipOf = (id: string) => id.slice(0, id.lastIndexOf('-'));
    if (clipOf(pose.pictureId) !== clipOf(this.pictureId)) this.clipMs = 0;
    else this.clipMs += deltaMs;
    this.pictureId = pose.pictureId;
    const picture = gamePicture(pose.pictureId);
    const playing = Math.floor((this.clipMs / 1000) * (picture.frameRate ?? 0)) % picture.frames;
    const [px, py] = [Math.round(x), Math.round(y)];
    this.sprite
      .setTexture(picture.texture, frameOf(picture, pose.frame ?? playing))
      .setPosition(px, py - Math.round(height))
      .setDepth(standingDepth(y))
      .setAlpha(alpha)
      .setVisible(alpha > 0);
    this.shadow
      .setPosition(px, py)
      .setScale(Math.max(0.5, 1 - height / 80))
      .setAlpha(alpha)
      .setVisible(alpha > 0);
    if (this.flashMs > 0) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();
    this.flashMs = Math.max(0, this.flashMs - deltaMs);
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
