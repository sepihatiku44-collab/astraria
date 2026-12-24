import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import { frameOf, gamePicture } from '../pictures';

const MAX_NUMBERS = 24;
const NUMBER_MS = 750;
const DIGIT_WIDTH = 6;

interface DamageNumber {
  digits: Phaser.GameObjects.Image[];
  x: number;
  y: number;
  scale: number;
  ageMs: number;
}

export type NumberStyle = 'digit' | 'digit-critical' | 'digit-hurt' | 'digit-heal';

/** Numbers over someone who was hit or healed. The same at every quality. */
export class DamageNumbers {
  private readonly pool: DamageNumber[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** scale 2 is for the last blow of an ultimate. */
  add(value: number, x: number, y: number, style: NumberStyle, scale: 1 | 2 = 1) {
    let entry = this.pool.find(({ ageMs }) => ageMs >= NUMBER_MS);
    if (!entry) {
      if (this.pool.length >= MAX_NUMBERS) return;
      entry = { digits: [], x: 0, y: 0, scale, ageMs: 0 };
      this.pool.push(entry);
    }
    const names = [...String(value)];
    if (style === 'digit-heal') names.unshift('plus');
    entry.x = x - ((names.length - 1) * DIGIT_WIDTH * scale) / 2;
    entry.y = y;
    entry.scale = scale;
    entry.ageMs = 0;
    for (const [index, name] of names.entries()) {
      const picture = gamePicture(`${style}-${name}`);
      let image = entry.digits[index];
      if (!image) {
        image = this.scene.add.image(0, 0, picture.texture).setDepth(DEPTH.number);
        entry.digits.push(image);
      }
      image.setFrame(frameOf(picture)).setScale(scale).setVisible(true).setAlpha(1);
    }
    for (const image of entry.digits.slice(names.length)) image.setVisible(false);
    this.place(entry);
  }

  clear() {
    for (const entry of this.pool) {
      entry.ageMs = NUMBER_MS;
      for (const image of entry.digits) image.setVisible(false);
    }
  }

  update(deltaMs: number) {
    for (const entry of this.pool) {
      if (entry.ageMs >= NUMBER_MS) continue;
      entry.ageMs += deltaMs;
      if (entry.ageMs >= NUMBER_MS) for (const image of entry.digits) image.setVisible(false);
      else this.place(entry);
    }
  }

  /** Pops up quickly, then hangs in the air. */
  private place({ digits, x, y, scale, ageMs }: DamageNumber) {
    const progress = ageMs / NUMBER_MS;
    const rise = 22 * (1 - (1 - progress) ** 3);
    digits.forEach((image, index) => {
      image.setPosition(Math.round(x + index * DIGIT_WIDTH * scale), Math.round(y - rise));
      if (progress > 0.75) image.setAlpha(0.5);
    });
  }
}
