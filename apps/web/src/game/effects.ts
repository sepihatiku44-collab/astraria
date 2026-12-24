import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { actorPicture, frameOf } from './pictures';

/** The most effects of each kind at the same time. More are skipped, never queued. */
const MAX_BURSTS = 24;
const MAX_MOTES = 90;
const MAX_GHOSTS = 8;
const GHOST_MS = 220;
const MAX_NUMBERS = 16;
const NUMBER_MS = 750;
const DIGIT_WIDTH = 6;

interface DamageNumber {
  digits: Phaser.GameObjects.Image[];
  x: number;
  y: number;
  ageMs: number;
}

export interface Mote {
  spriteId: 'mote-gold' | 'mote-blue';
  x: number;
  y: number;
  /** Pixels per second, and how fast it is pulled down. */
  vx: number;
  vy: number;
  gravity: number;
  lifeMs: number;
}

interface LiveMote {
  sprite: Phaser.GameObjects.Image;
  mote: Mote;
  ageMs: number;
}

interface Ghost {
  sprite: Phaser.GameObjects.Image;
  ageMs: number;
}

export type NumberStyle = 'digit' | 'digit-critical' | 'digit-hurt';

/** Short effects. Everything is reused, so a long fight creates no new objects. */
export class Effects {
  private readonly bursts: Phaser.GameObjects.Sprite[] = [];
  private readonly numbers: DamageNumber[] = [];
  private readonly motes: LiveMote[] = [];
  private readonly ghosts: Ghost[] = [];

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

  /** A small light that flies. */
  mote(mote: Mote) {
    const picture = actorPicture(mote.spriteId);
    let live = this.motes.find(({ sprite }) => !sprite.visible);
    if (!live) {
      if (this.motes.length >= MAX_MOTES) return;
      const sprite = this.scene.add.image(0, 0, picture.texture).setDepth(DEPTH.effect);
      live = { sprite: sprite.setBlendMode('ADD'), mote, ageMs: 0 };
      this.motes.push(live);
    }
    live.mote = mote;
    live.ageMs = 0;
    live.sprite.setPosition(mote.x, mote.y).setFrame(frameOf(picture)).setVisible(true);
  }

  /** Leaves a fading blue copy of a picture behind. */
  ghost(source: Phaser.GameObjects.Sprite) {
    let ghost = this.ghosts.find(({ sprite }) => !sprite.visible);
    if (!ghost) {
      if (this.ghosts.length >= MAX_GHOSTS) return;
      ghost = { sprite: this.scene.add.image(0, 0, source.texture), ageMs: 0 };
      ghost.sprite.setDepth(DEPTH.ghost).setTintFill(0x3cb0ff);
      this.ghosts.push(ghost);
    }
    ghost.ageMs = 0;
    ghost.sprite
      .setFrame(source.frame.name)
      .setOrigin(source.originX, source.originY)
      .setPosition(source.x, source.y)
      .setFlipX(source.flipX)
      .setVisible(true);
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
    for (const live of this.motes) {
      if (!live.sprite.visible) continue;
      const { mote, sprite } = live;
      live.ageMs += deltaMs;
      const progress = live.ageMs / mote.lifeMs;
      if (progress >= 1) {
        sprite.setVisible(false);
        continue;
      }
      const seconds = live.ageMs / 1000;
      const picture = actorPicture(mote.spriteId);
      sprite
        .setFrame(frameOf(picture, Math.floor(progress * picture.frames.length)))
        .setPosition(
          Math.round(mote.x + mote.vx * seconds),
          Math.round(mote.y + mote.vy * seconds + (mote.gravity * seconds * seconds) / 2),
        );
    }
    for (const ghost of this.ghosts) {
      if (!ghost.sprite.visible) continue;
      ghost.ageMs += deltaMs;
      ghost.sprite.setAlpha(0.55 * (1 - ghost.ageMs / GHOST_MS));
      if (ghost.ageMs >= GHOST_MS) ghost.sprite.setVisible(false);
    }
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
