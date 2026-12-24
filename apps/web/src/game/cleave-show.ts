import { approach, type ActiveAttack } from '@astraria/game-rules';
import type Phaser from 'phaser';
import { DEPTH } from './depth';
import type { Effects } from './effects';
import { actorPicture, frameOf } from './pictures';

const DIM = 0.55;
const DIM_IN_PER_SECOND = 3.5;
const DIM_OUT_PER_SECOND = 1.8;
const FLASH_MS = 150;
/** It stays dark for a moment after the last blow, so the pillar shines. */
const DARK_AFTER_MS = 200;
/** The crest appears, shines, stays and breaks up. Start of each frame in milliseconds. */
const CREST_TIMES = [0, 60, 130, 200, 380];
const CREST_END_MS = 450;

interface Place {
  x: number;
  y: number;
  facing: -1 | 1;
  sprite: Phaser.GameObjects.Sprite;
}

export interface CleaveShowOptions {
  reducedMotion: boolean;
  shake(ms: number, size: number): void;
}

/**
 * The big show around Cleave: the meadow gets dark, a circle and the crest of the Vanguard gather
 * light, then turns of blue light, then a pillar. It only reads the attack, the rules do the damage.
 */
export class CleaveShow {
  private readonly circle: Phaser.GameObjects.Image;
  private readonly rays: Phaser.GameObjects.Image;
  private readonly crest: Phaser.GameObjects.Image;
  private readonly dim: Phaser.GameObjects.Rectangle;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private running: ActiveAttack | null = null;
  private struck = false;
  private dimAlpha = 0;
  private flashMs = 0;
  private moteWaitMs = 0;
  private ghostWaitMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly effects: Effects,
    private readonly options: CleaveShowOptions,
  ) {
    const light = (spriteId: string, depth: number) => {
      const { texture, pivot } = actorPicture(spriteId);
      return scene.add
        .image(0, 0, texture)
        .setOrigin(pivot.x, pivot.y)
        .setBlendMode('ADD')
        .setDepth(depth)
        .setVisible(false);
    };
    const screen = (color: number, depth: number) =>
      scene.add.rectangle(0, 0, 1, 1, color).setOrigin(0).setScrollFactor(0).setDepth(depth);
    this.circle = light('circle', DEPTH.aura);
    this.crest = light('crest', DEPTH.aura);
    this.rays = light('rays', DEPTH.effect);
    this.dim = screen(0x0b1030, DEPTH.dim).setVisible(false);
    this.flash = screen(0xdff4ff, DEPTH.flash).setVisible(false);
  }

  update(attack: ActiveAttack | null, place: Place, clockMs: number, deltaMs: number) {
    const active = attack?.spec.vfxId === 'cleave' ? attack : null;
    if (active !== this.running) {
      this.running = active;
      this.struck = false;
    }
    const lastStrikeMs = active
      ? active.spec.startupMs + (active.spec.strikes.at(-1)?.atMs ?? 0)
      : 0;
    const beforeEnd = active !== null && active.elapsedMs < lastStrikeMs;
    this.updateScreen(active !== null && active.elapsedMs < lastStrikeMs + DARK_AFTER_MS, deltaMs);

    this.circle.setVisible(active !== null);
    this.rays.setVisible(beforeEnd);
    this.crest.setVisible(active !== null && active.elapsedMs < CREST_END_MS);
    if (!active) return;

    const { x, y } = place.sprite;
    const show = (image: Phaser.GameObjects.Image, id: string, frame: number, top: number) =>
      image.setFrame(frameOf(actorPicture(id), frame)).setPosition(x, y - top);
    show(this.circle, 'circle', Math.floor(clockMs / 70) % 6, 0);
    show(this.rays, 'rays', Math.floor(clockMs / 60) % 6, 0);
    const crestFrame = CREST_TIMES.findLastIndex((ms) => active.elapsedMs >= ms);
    show(this.crest, 'crest', Math.max(0, crestFrame), 46);

    this.moteWaitMs -= deltaMs;
    this.ghostWaitMs -= deltaMs;
    if (active.elapsedMs < active.spec.startupMs) this.gather(x, y);
    else if (beforeEnd) this.scatter(place);
    else if (!this.struck) this.strike(x + place.facing * 34, y);
  }

  private updateScreen(dark: boolean, deltaMs: number) {
    const { width, height } = this.scene.scale;
    const speed = dark ? DIM_IN_PER_SECOND : DIM_OUT_PER_SECOND;
    this.dimAlpha = approach(this.dimAlpha, dark ? DIM : 0, (speed * deltaMs) / 1000);
    this.dim
      .setVisible(this.dimAlpha > 0)
      .setSize(width, height)
      .setAlpha(this.dimAlpha);
    this.flashMs = Math.max(0, this.flashMs - deltaMs);
    this.flash
      .setVisible(this.flashMs > 0)
      .setSize(width, height)
      .setAlpha((0.4 * this.flashMs) / FLASH_MS);
  }

  /** Golden lights fly to the raised sword. */
  private gather(x: number, y: number) {
    if (this.moteWaitMs > 0) return;
    this.moteWaitMs = 22;
    const angle = Math.random() * Math.PI * 2;
    const distance = 50 + Math.random() * 40;
    const lifeMs = 300;
    const from = {
      x: x + Math.cos(angle) * distance,
      y: y - 58 + Math.sin(angle) * distance * 0.7,
    };
    const speed = 1000 / lifeMs;
    this.effects.mote({
      spriteId: 'mote-gold',
      ...from,
      vx: (x - from.x) * speed,
      vy: (y - 72 - from.y) * speed,
      gravity: 0,
      lifeMs,
    });
  }

  /** Blue lights and copies of the Vanguard while turning. */
  private scatter({ x, y, sprite }: Place) {
    if (this.ghostWaitMs <= 0) {
      this.ghostWaitMs = 55;
      this.effects.ghost(sprite);
    }
    if (this.moteWaitMs > 0) return;
    this.moteWaitMs = 18;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.effects.mote({
      spriteId: 'mote-blue',
      x: x + side * (40 + Math.random() * 40),
      y: y - 22 + (Math.random() - 0.5) * 24,
      vx: side * (60 + Math.random() * 120),
      vy: -40 - Math.random() * 70,
      gravity: 160,
      lifeMs: 420,
    });
  }

  private strike(x: number, y: number) {
    this.struck = true;
    this.effects.burst('burst', x, y);
    if (!this.options.reducedMotion) this.flashMs = FLASH_MS;
    this.options.shake(340, 4);
    for (let i = 0; i < 34; i++) {
      const angle = -Math.PI * (0.08 + 0.84 * Math.random());
      const speed = 110 + Math.random() * 230;
      this.effects.mote({
        spriteId: i % 3 === 0 ? 'mote-gold' : 'mote-blue',
        x: x + (Math.random() - 0.5) * 30,
        y: y - 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 420,
        lifeMs: 500 + Math.random() * 450,
      });
    }
  }
}
