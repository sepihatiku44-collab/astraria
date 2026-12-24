import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { frameOf, gamePicture, hasPicture } from './pictures';

/** How much light an aura may use. */
export interface AuraStyle {
  /** 0 to 1: the setting for the light of effects. */
  opacity: number;
  /** It does not turn or beat. */
  still: boolean;
  /** Only the ring on the ground, for slow devices. */
  groundOnly: boolean;
}

/** null = none. strength: 0 to 1, for a buff that is about to end. */
export interface AuraWish {
  id: string;
  strength: number;
}

const FADE_MS = 320;
/**
 * Skills must stay brighter than anything that is always there. Auras also cover a little instead of
 * only adding light, or nobody could see them on pale stone.
 */
const LIGHT = { ground: 0.62, back: 0.7, front: 0.85, wings: 0.85, halo: 0.75 };
const BEAT_MS = 1500;
const PARTS = ['ground', 'back', 'halo', 'wings', 'front'] as const;

/**
 * Light that stays around a hero, in separate pictures: on the ground, behind the body, before it, and
 * on the back like wings, or as a halo that is always behind. All but the first lie in the figure, so other people can stand before and behind them.
 */
export class AuraView {
  private readonly images: Record<(typeof PARTS)[number], Phaser.GameObjects.Image>;
  private id: string | null = null;
  private level = 0;
  private ageMs = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly figure: Phaser.GameObjects.Container,
  ) {
    const { texture } = gamePicture('shadow');
    const add = () => scene.add.image(0, 0, texture).setVisible(false);
    this.images = {
      ground: add().setDepth(DEPTH.groundLight),
      back: add(),
      halo: add(),
      wings: add(),
      front: add(),
    };
    this.arrange();
  }

  destroy() {
    for (const image of Object.values(this.images)) image.destroy();
  }

  /** Lies around all layers of the figure again, after they have changed. */
  arrange() {
    this.figure.addAt(this.images.wings, 0);
    this.figure.addAt(this.images.halo, 0);
    this.figure.addAt(this.images.back, 0);
    this.figure.add(this.images.front);
    this.figure.bringToTop(this.images.front);
  }

  /** What can be seen now. */
  get shown(): string | null {
    return this.level > 0 ? this.id : null;
  }

  /** Who turns their back to us has the wings before them. */
  turn(away: boolean) {
    if (away) this.figure.bringToTop(this.images.wings);
    else this.figure.sendToBack(this.images.wings);
  }

  /** x, y = the feet. */
  show(wish: AuraWish | null, x: number, y: number, deltaMs: number, style: AuraStyle) {
    this.ageMs += deltaMs;
    const step = deltaMs / FADE_MS;
    if (wish && this.level === 0) this.id = wish.id;
    // Another aura waits until the old one is gone
    const goal = wish && wish.id === this.id ? wish.strength : 0;
    this.level += Math.max(-step, Math.min(step, goal - this.level));
    const beat = style.still ? 1 : 0.88 + 0.12 * Math.sin((this.ageMs / BEAT_MS) * Math.PI * 2);
    for (const part of PARTS) {
      const image = this.images[part];
      const exists = hasPicture(`aura-${this.id}-${part}`);
      const visible = this.level > 0 && exists && (part === 'ground' || !style.groundOnly);
      image.setVisible(visible);
      if (!visible) continue;
      const picture = gamePicture(`aura-${this.id}-${part}`);
      const frame = style.still
        ? 0
        : Math.floor((this.ageMs / 1000) * (picture.frameRate ?? 0)) % picture.frames;
      image
        .setTexture(picture.texture, frameOf(picture, frame))
        .setOrigin(picture.pivot.x, picture.pivot.y)
        .setAlpha(this.level * LIGHT[part] * style.opacity * beat);
    }
    this.images.ground.setPosition(x, y);
  }
}
