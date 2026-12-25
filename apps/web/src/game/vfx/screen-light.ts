import { approach } from '@aetheria/game-rules';
import type Phaser from 'phaser';
import { DEPTH } from '../depth';

const DIM_IN_PER_SECOND = 3.5;
const DIM_OUT_PER_SECOND = 1.6;
const BLOW_ALPHA = 0.62;
const BLOW_MS = 70;

/** Darkness behind a big skill, and the flash of its last blow. Covers the whole screen. */
export class ScreenLight {
  private readonly dimPlate: Phaser.GameObjects.Rectangle;
  private readonly flashPlate: Phaser.GameObjects.Rectangle;
  private dimTarget = 0;
  private dimLeftMs = 0;
  private flashAlpha = 0;
  private flashMs = 0;
  private flashLeftMs = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const plate = (depth: number) =>
      scene.add
        .rectangle(0, 0, 1, 1, 0)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(depth)
        .setVisible(false)
        .setAlpha(0);
    this.dimPlate = plate(DEPTH.dim);
    this.flashPlate = plate(DEPTH.flash).setBlendMode('ADD');
  }

  dim(color: number, alpha: number, forMs: number) {
    this.dimPlate.setFillStyle(color);
    this.dimTarget = alpha;
    this.dimLeftMs = forMs;
  }

  flash(color: number, alpha: number, forMs: number) {
    this.flashPlate.setFillStyle(color);
    this.flashAlpha = alpha;
    this.flashMs = Math.max(1, forMs);
    this.flashLeftMs = forMs;
  }

  /** The picture of the strongest blow: everything is dark for a moment, and the light goes out of it. */
  blow(ink: number, light: number) {
    this.dim(ink, BLOW_ALPHA, BLOW_MS);
    this.dimPlate.setAlpha(BLOW_ALPHA);
    this.flash(light, 0.26, 190);
  }

  /** Let the light come back at once, for example when the skill was interrupted. */
  brighten() {
    this.dimLeftMs = 0;
  }

  clear() {
    this.dimLeftMs = 0;
    this.flashLeftMs = 0;
    this.dimPlate.setAlpha(0);
  }

  update(deltaMs: number) {
    const { width, height } = this.scene.scale;
    this.dimLeftMs = Math.max(0, this.dimLeftMs - deltaMs);
    const dark = this.dimLeftMs > 0;
    const speed = dark ? DIM_IN_PER_SECOND : DIM_OUT_PER_SECOND;
    const target = dark ? this.dimTarget : 0;
    const dimAlpha = approach(this.dimPlate.alpha, target, (speed * deltaMs) / 1000);
    this.dimPlate
      .setVisible(dimAlpha > 0)
      .setSize(width, height)
      .setAlpha(dimAlpha);
    this.flashLeftMs = Math.max(0, this.flashLeftMs - deltaMs);
    this.flashPlate
      .setVisible(this.flashLeftMs > 0)
      .setSize(width, height)
      .setAlpha((this.flashAlpha * this.flashLeftMs) / Math.max(1, this.flashMs));
  }
}
