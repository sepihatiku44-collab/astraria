import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import { frameOf, gamePicture, type Picture } from '../pictures';
import { takeFree } from './pool';
import type { VfxQuality } from './quality';

/** What flies apart is thrown: very fast at first, and then the air holds it. */
const AIR = 3.2;
/** Splinters are matter: they are laid over the ground, not added to it like light. */
const isSolid = (spriteId: string) => spriteId.startsWith('chip-');
/** Lights that live longer than this turn and glitter instead of getting smaller all the time. */
const LONG_LIFE_MS = 900;

export interface Mote {
  spriteId: string;
  x: number;
  y: number;
  /** Pixels per second, and how fast it is pulled down. */
  vx: number;
  vy: number;
  gravity: number;
  lifeMs: number;
  /** Swings from side to side this far, like a petal. */
  sway: number;
  /** The air slows it down. */
  thrown?: true;
}

interface LiveMote {
  sprite: Phaser.GameObjects.Image;
  picture: Picture;
  mote: Mote;
  ageMs: number;
}

const between = (from: number, to: number) => from + (to - from) * Math.random();
export const pick = <T>(list: readonly T[]): T =>
  list[Math.floor(Math.random() * list.length)] as T;

/** How a group of small lights flies. */
export interface MoteShape {
  spriteIds: readonly string[];
  pattern: 'burst' | 'fountain' | 'ahead' | 'gather' | 'rise' | 'fall';
  /** Pixels per second, from and to. */
  speed: readonly [number, number];
  lifeMs: readonly [number, number];
  gravity: number;
}

/** Shapes that many skills use. */
export const gather = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'gather', speed: [90, 150], lifeMs: [180, 320], gravity: 0 },
});
export const spray = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'burst', speed: [60, 210], lifeMs: [260, 620], gravity: 70 },
});
export const rise = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'rise', speed: [20, 70], lifeMs: [500, 1300], gravity: 0 },
});

/** One small light of a group. angle: the way of "ahead", in radians. */
export function moteFrom(cue: MoteShape, x: number, y: number, angle = 0): Mote {
  const speed = between(...cue.speed);
  const lifeMs = between(...cue.lifeMs);
  const mote = { spriteId: pick(cue.spriteIds), x, y, vx: 0, vy: 0, lifeMs, sway: 0 };
  const fly = (way: number) => ({ vx: Math.cos(way) * speed, vy: Math.sin(way) * speed });
  const { gravity } = cue;
  switch (cue.pattern) {
    case 'burst':
      return { ...mote, thrown: true, gravity, ...fly(between(0, Math.PI * 2)) };
    case 'fountain':
      return { ...mote, thrown: true, gravity, ...fly(-Math.PI * between(0.06, 0.94)) };
    case 'ahead':
      return { ...mote, thrown: true, gravity, ...fly(angle + between(-1.1, 1.1)) };
    case 'gather': {
      // Starts so far away that it reaches the middle at the end of its life
      const { vx, vy } = fly(between(0, Math.PI * 2));
      const way = lifeMs / 1000;
      return { ...mote, gravity: 0, vx, vy, x: x - vx * way, y: y - vy * way };
    }
    case 'rise':
      return { ...mote, gravity, vx: between(-14, 14), vy: -speed };
    case 'fall':
      return { ...mote, gravity, vx: between(-30, -6), vy: speed, sway: between(4, 13) };
  }
}

/** Many small lights. The objects are used again and again. */
export class Motes {
  private readonly pool: LiveMote[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly quality: () => VfxQuality,
    private readonly opacity: () => number,
  ) {}

  get count(): number {
    return this.pool.filter(({ sprite }) => sprite.visible).length;
  }

  add(mote: Mote) {
    const { maxMotes, moteShare } = this.quality();
    if (Math.random() > moteShare) return;
    const picture = gamePicture(mote.spriteId);
    const live = takeFree(this.pool, maxMotes, () => {
      const sprite = this.scene.add.image(0, 0, picture.texture);
      return { sprite: sprite.setDepth(DEPTH.mote), picture, mote, ageMs: 0 };
    });
    if (!live) return;
    live.picture = picture;
    live.mote = mote;
    live.ageMs = 0;
    live.sprite
      .setTexture(picture.texture, frameOf(picture))
      .setPosition(Math.round(mote.x), Math.round(mote.y))
      .setBlendMode(isSolid(mote.spriteId) ? 'NORMAL' : 'ADD')
      .setAlpha(this.opacity())
      .setVisible(true);
  }

  clear() {
    for (const { sprite } of this.pool) sprite.setVisible(false);
  }

  update(deltaMs: number) {
    for (const live of this.pool) {
      const { sprite, mote, picture } = live;
      if (!sprite.visible) continue;
      live.ageMs += deltaMs;
      const progress = live.ageMs / mote.lifeMs;
      if (progress >= 1) {
        sprite.setVisible(false);
        continue;
      }
      const seconds = live.ageMs / 1000;
      const count = picture.frames;
      const frame =
        mote.lifeMs > LONG_LIFE_MS && progress < 0.85
          ? Math.floor(seconds * (picture.frameRate ?? 1)) % (count - 1)
          : Math.floor(progress * count);
      // The same way as before after a third of a second, but most of it in the first moment
      const flown = mote.thrown ? (1.55 * (1 - Math.exp(-AIR * seconds))) / AIR : seconds;
      const swing = mote.sway * Math.sin(seconds * 3.4 + mote.sway);
      sprite
        .setFrame(frameOf(picture, frame))
        .setPosition(
          Math.round(mote.x + mote.vx * flown + swing),
          Math.round(mote.y + mote.vy * flown + (mote.gravity * seconds * seconds) / 2),
        );
    }
  }
}
