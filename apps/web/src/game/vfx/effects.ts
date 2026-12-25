import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import { DamageNumbers } from './damage-numbers';
import { LiveSprites } from './live-sprites';
import { Motes } from './motes';
import type { VfxQuality } from './quality';
import { ScreenLight } from './screen-light';

/** Everything short-lived in one place. All of it is reused, so a long fight creates nothing new. */
export class Effects {
  readonly sprites: LiveSprites;
  readonly motes: Motes;
  readonly numbers: DamageNumbers;
  readonly screen: ScreenLight;

  constructor(
    scene: Phaser.Scene,
    private readonly quality: () => VfxQuality,
    opacity: () => number,
  ) {
    this.sprites = new LiveSprites(scene, quality, opacity);
    this.motes = new Motes(scene, quality, opacity);
    this.numbers = new DamageNumbers(scene);
    this.screen = new ScreenLight(scene);
  }

  /** False when smoke and the like would take the place of something that matters. */
  get hasRoom(): boolean {
    const { extras, maxSprites } = this.quality();
    return extras && this.sprites.count < maxSprites * 0.6;
  }

  /** Plays an animation once at a place. */
  burst(spriteId: string, x: number, y: number, additive = true) {
    this.sprites.play({ spriteId, x, y, depth: DEPTH.effect, additive });
  }

  clear() {
    this.sprites.clear();
    this.motes.clear();
    this.numbers.clear();
    this.screen.clear();
  }

  update(deltaMs: number) {
    this.sprites.update(deltaMs);
    this.motes.update(deltaMs);
    this.numbers.update(deltaMs);
    this.screen.update(deltaMs);
  }
}
