import type Phaser from 'phaser';
import { ClipClock, type Pose } from './clip-clock';
import { DEPTH, standingDepth } from './depth';
import { frameOf, gamePicture } from './pictures';

/** How someone looks for a moment. safe = nothing can hit them now. hidden = no monster sees them. */
export type Mood = 'normal' | 'hit' | 'safe' | 'hidden';

const SAFE_TINT = 0x8fb8ff;
const HIDDEN_TINT = 0x7a5cc0;
export const HIDDEN_ALPHA = 0.62;

export function setMood(image: Phaser.GameObjects.Image, mood: Mood) {
  if (mood === 'hit') image.setTintFill(0xffffff);
  else if (mood === 'safe') image.setTint(SAFE_TINT);
  else if (mood === 'hidden') image.setTint(HIDDEN_TINT);
  else image.clearTint();
}

/** The soft spot below everyone who stands on the map. */
export function addShadow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const spot = gamePicture('shadow');
  return scene.add.image(0, 0, spot.texture, frameOf(spot)).setDepth(DEPTH.shadow);
}

/** Someone who always looks the same: one picture and the shadow below it. */
export class ActorView {
  private readonly image: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly clock = new ClipClock();
  private flashMs = 0;

  /** id = the first part of the names of its pictures. */
  constructor(
    scene: Phaser.Scene,
    private readonly id: string,
  ) {
    const { texture, pivot } = gamePicture(`${id}-idle-s`);
    this.shadow = addShadow(scene);
    this.image = scene.add.image(0, 0, texture).setOrigin(pivot.x, pivot.y);
  }

  destroy() {
    this.image.destroy();
    this.shadow.destroy();
  }

  /** 0 = not seen, 1 = solid. */
  fade(share: number) {
    this.image.setAlpha(share);
    this.shadow.setAlpha(share);
  }

  /** Turns white for a moment. */
  flash(ms: number) {
    this.flashMs = ms;
  }

  /** x, y = the feet. height = how far above the ground. */
  show(pose: Pose, x: number, y: number, deltaMs: number, height = 0, visible = true) {
    const picture = gamePicture(`${this.id}-${pose.clip}-${pose.direction}`);
    const { frame } = this.clock.tick(pose, picture, deltaMs);
    const [px, py] = [Math.round(x), Math.round(y)];
    this.image
      .setTexture(picture.texture, frameOf(picture, frame))
      .setPosition(px, py - Math.round(height))
      .setDepth(standingDepth(y))
      .setVisible(visible);
    this.shadow
      .setPosition(px, py)
      .setScale(Math.max(0.5, 1 - height / 80))
      .setVisible(visible);
    setMood(this.image, this.flashMs > 0 ? 'hit' : 'normal');
    this.flashMs = Math.max(0, this.flashMs - deltaMs);
  }
}
