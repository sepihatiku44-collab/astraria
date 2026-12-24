import type Phaser from 'phaser';
import { frameOf, gamePicture, type Picture } from '../pictures';
import type { VfxQuality } from './quality';

const CUT_SHORT_MS = 90;

export interface SpriteOrder {
  spriteId: string;
  x: number;
  y: number;
  facing: -1 | 1;
  depth: number;
  additive: boolean;
  scale: number;
  alpha: number;
  /** Repeats its frames for this long. null = plays once. */
  holdMs: number | null;
  fadeInMs: number;
  fadeOutMs: number;
  velocity: { x: number; y: number };
  /** Something that moves. x and y are then measured from it. */
  anchor: { x: number; y: number } | null;
}

interface LiveSprite {
  sprite: Phaser.GameObjects.Image;
  picture: Picture;
  order: SpriteOrder;
  ageMs: number;
  endMs: number;
}

const DEFAULTS: Omit<SpriteOrder, 'spriteId' | 'x' | 'y' | 'depth'> = {
  facing: 1,
  additive: true,
  scale: 1,
  alpha: 1,
  holdMs: null,
  fadeInMs: 0,
  fadeOutMs: 0,
  velocity: { x: 0, y: 0 },
  anchor: null,
};

/** Animations that play and go away by themselves. The objects are used again and again. */
export class LiveSprites {
  private readonly pool: LiveSprite[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly quality: () => VfxQuality,
  ) {}

  get count(): number {
    return this.pool.filter(({ sprite }) => sprite.visible).length;
  }

  /** When too many are on the screen, more are skipped, never queued. */
  play(wanted: Partial<SpriteOrder> & Pick<SpriteOrder, 'spriteId' | 'x' | 'y' | 'depth'>) {
    const order = { ...DEFAULTS, ...wanted };
    const picture = gamePicture(order.spriteId);
    let live = this.pool.find(({ sprite }) => !sprite.visible);
    if (!live) {
      if (this.pool.length >= this.quality().maxSprites) return;
      const sprite = this.scene.add.image(0, 0, picture.texture);
      live = { sprite, picture, order, ageMs: 0, endMs: 0 };
      this.pool.push(live);
    }
    live.picture = picture;
    live.order = order;
    live.ageMs = 0;
    live.endMs =
      order.holdMs === null
        ? (picture.frames.length / (picture.frameRate ?? 12)) * 1000
        : order.holdMs + order.fadeOutMs;
    live.sprite
      .setTexture(picture.texture, frameOf(picture))
      .setOrigin(picture.pivot.x, picture.pivot.y)
      .setFlipX(order.facing === -1)
      .setBlendMode(order.additive ? 'ADD' : 'NORMAL')
      .setDepth(order.depth)
      .setScale(order.scale)
      .setVisible(true);
    this.draw(live);
  }

  /** Everything that moves with this anchor fades quickly. For an attack that was interrupted. */
  cutShort(anchor: object) {
    for (const live of this.pool) {
      if (!live.sprite.visible || live.order.anchor !== anchor) continue;
      live.order = { ...live.order, fadeOutMs: CUT_SHORT_MS };
      live.endMs = Math.min(live.endMs, live.ageMs + CUT_SHORT_MS);
    }
  }

  clear() {
    for (const { sprite } of this.pool) sprite.setVisible(false);
  }

  update(deltaMs: number) {
    for (const live of this.pool) {
      if (!live.sprite.visible) continue;
      live.ageMs += deltaMs;
      if (live.ageMs >= live.endMs) live.sprite.setVisible(false);
      else this.draw(live);
    }
  }

  private draw({ sprite, picture, order, ageMs, endMs }: LiveSprite) {
    const { anchor, velocity, facing, fadeInMs, fadeOutMs } = order;
    const seconds = ageMs / 1000;
    const frame = Math.floor(seconds * (picture.frameRate ?? 0)) % picture.frames.length;
    const fadeIn = fadeInMs > 0 ? Math.min(1, ageMs / fadeInMs) : 1;
    const fadeOut = fadeOutMs > 0 ? Math.min(1, (endMs - ageMs) / fadeOutMs) : 1;
    sprite
      .setFrame(frameOf(picture, frame))
      .setAlpha(order.alpha * fadeIn * fadeOut)
      .setPosition(
        Math.round((anchor?.x ?? 0) + order.x + facing * velocity.x * seconds),
        Math.round((anchor?.y ?? 0) + order.y + velocity.y * seconds),
      );
  }
}
