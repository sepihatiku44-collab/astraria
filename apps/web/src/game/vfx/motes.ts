import type { ParticlesCue } from '@astraria/shared';
import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import { frameOf, gamePicture, type Picture } from '../pictures';
import type { VfxQuality } from './quality';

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

type Shape = Pick<ParticlesCue, 'spriteIds' | 'pattern' | 'speed' | 'lifeMs' | 'gravity'>;

/** One small light of a cue, at a place. */
export function moteFrom(cue: Shape, x: number, y: number, facing: -1 | 1): Mote {
  const speed = between(...cue.speed);
  const lifeMs = between(...cue.lifeMs);
  const mote = { spriteId: pick(cue.spriteIds), x, y, vx: 0, vy: 0, lifeMs, sway: 0 };
  const fly = (angle: number) => ({ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  const { gravity } = cue;
  switch (cue.pattern) {
    case 'burst':
      return { ...mote, gravity, ...fly(between(0, Math.PI * 2)) };
    case 'fountain':
      return { ...mote, gravity, ...fly(-Math.PI * between(0.06, 0.94)) };
    case 'ahead': {
      const { vx, vy } = fly(between(-0.75, 0.55));
      return { ...mote, gravity, vx: vx * facing, vy };
    }
    case 'gather': {
      // Starts so far away that it reaches the middle at the end of its life
      const { vx, vy } = fly(between(0, Math.PI * 2));
      const way = lifeMs / 1000;
      return { ...mote, gravity: 0, vx, vy, x: x - vx * way, y: y - vy * way };
    }
    case 'rise':
      return { ...mote, gravity, vx: between(-14, 14), vy: -speed };
    case 'fall':
      return { ...mote, gravity, vx: between(-26, 10) * facing, vy: speed, sway: between(4, 13) };
  }
}

/** Many small lights. The objects are used again and again. */
export class Motes {
  private readonly pool: LiveMote[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly quality: () => VfxQuality,
  ) {}

  get count(): number {
    return this.pool.filter(({ sprite }) => sprite.visible).length;
  }

  add(mote: Mote) {
    const { maxMotes, moteShare } = this.quality();
    if (Math.random() > moteShare) return;
    const picture = gamePicture(mote.spriteId);
    let live = this.pool.find(({ sprite }) => !sprite.visible);
    if (!live) {
      if (this.pool.length >= maxMotes) return;
      const sprite = this.scene.add.image(0, 0, picture.texture);
      live = { sprite: sprite.setDepth(DEPTH.mote).setBlendMode('ADD'), picture, mote, ageMs: 0 };
      this.pool.push(live);
    }
    live.picture = picture;
    live.mote = mote;
    live.ageMs = 0;
    live.sprite
      .setTexture(picture.texture, frameOf(picture))
      .setPosition(Math.round(mote.x), Math.round(mote.y))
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
      const count = picture.frames.length;
      const frame =
        mote.lifeMs > LONG_LIFE_MS && progress < 0.85
          ? Math.floor(seconds * (picture.frameRate ?? 1)) % (count - 1)
          : Math.floor(progress * count);
      const swing = mote.sway * Math.sin(seconds * 3.4 + mote.sway);
      sprite
        .setFrame(frameOf(picture, frame))
        .setPosition(
          Math.round(mote.x + mote.vx * seconds + swing),
          Math.round(mote.y + mote.vy * seconds + (mote.gravity * seconds * seconds) / 2),
        );
    }
  }
}
