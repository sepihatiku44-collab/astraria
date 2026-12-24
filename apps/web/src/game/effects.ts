import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { actorPicture, frameOf } from './pictures';

/** The most effects of each kind at the same time. More are skipped, never queued. */
const MAX_BURSTS = 24;
const MAX_NUMBERS = 16;
const NUMBER_MS = 750;
const DIGIT_WIDTH = 6;

interface DamageNumber {
  digits: Phaser.GameObjects.Image[];
  x: number;
  y: number;
  ageMs: number;
}

export type NumberStyle = 'digit' | 'digit-critical' | 'digit-hurt';

/** Short effects. Everything is reused, so a long fight creates no new objects. */
export class Effects {
  private readonly bursts: Phaser.GameObjects.Sprite[] = [];
  private readonly numbers: DamageNumber[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** Plays an animation once at a place. */
  burst(spriteId: string, x: number, y: number) {
    const picture = actorPicture(spriteId);
    let sprite = this.bursts.find(({ visible }) => !visible);
    if (!sprite) {
      if (this.bursts.length >= MAX_BURSTS) return;
      const created = this.scene.add.sprite(0, 0, picture.texture).setDepth(DEPTH.effect);
      created.on('animationcomplete', () => created.setVisible(false));
      this.bursts.push(created);
      sprite = created;
    }
    if (!this.scene.anims.exists(spriteId)) {
      this.scene.anims.create({
        key: spriteId,
        frames: picture.frames.map((frame) => ({ key: picture.texture, frame })),
        frameRate: picture.frameRate ?? 12,
      });
    }
    sprite
      .setPosition(Math.round(x), Math.round(y))
      .setOrigin(picture.pivot.x, picture.pivot.y)
      .setVisible(true)
      .play(spriteId);
  }

  number(value: number, x: number, y: number, style: NumberStyle) {
    let entry = this.numbers.find(({ ageMs }) => ageMs >= NUMBER_MS);
    if (!entry) {
      if (this.numbers.length >= MAX_NUMBERS) return;
      entry = { digits: [], x: 0, y: 0, ageMs: 0 };
      this.numbers.push(entry);
    }
    const text = String(value);
    entry.x = x - ((text.length - 1) * DIGIT_WIDTH) / 2;
    entry.y = y;
    entry.ageMs = 0;
    for (const [index, digit] of [...text].entries()) {
      const picture = actorPicture(`${style}-${digit}`);
      let image = entry.digits[index];
      if (!image) {
        image = this.scene.add.image(0, 0, picture.texture).setDepth(DEPTH.number);
        entry.digits.push(image);
      }
      image.setFrame(frameOf(picture)).setVisible(true).setAlpha(1);
    }
    for (const image of entry.digits.slice(text.length)) image.setVisible(false);
    this.placeNumber(entry);
  }

  update(deltaMs: number) {
    for (const entry of this.numbers) {
      if (entry.ageMs >= NUMBER_MS) continue;
      entry.ageMs += deltaMs;
      if (entry.ageMs >= NUMBER_MS) for (const image of entry.digits) image.setVisible(false);
      else this.placeNumber(entry);
    }
  }

  /** Pops up quickly, then hangs in the air. */
  private placeNumber({ digits, x, y, ageMs }: DamageNumber) {
    const progress = ageMs / NUMBER_MS;
    const rise = 22 * (1 - (1 - progress) ** 3);
    digits.forEach((image, index) => {
      image.setPosition(Math.round(x + index * DIGIT_WIDTH), Math.round(y - rise));
      if (progress > 0.75) image.setAlpha(0.5);
    });
  }
}
