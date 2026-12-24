import { foundationAssets, foundationTestMap } from '@astraria/content';
import { createFixedStep } from '@astraria/game-rules';
import type { SpriteAsset } from '@astraria/shared';
import Phaser from 'phaser';
import atlasData from '../assets/foundation.json';
import atlasUrl from '../assets/foundation.png';
import { createCameraPan, stepCameraPan } from './camera-pan';
import { buildTerrain } from './terrain';

const ATLAS = foundationAssets.id;
const GROUND_Y = 448;
const map = foundationTestMap;
const sprites = new Map(foundationAssets.sprites.map((sprite) => [sprite.id, sprite]));

/** Decoration of the test scene: [asset, x, y of its bottom]. */
const FLOATING: [string, number, number, parallax: number][] = [
  ['cloud-a', 60, 296, 0.06],
  ['cloud-b', 300, 330, 0.08],
  ['cloud-a', 520, 282, 0.06],
  ['cloud-b', 700, 316, 0.08],
  ['island-a', 400, 380, 0.12],
  ['island-b', 150, 372, 0.16],
  ['island-b', 640, 366, 0.16],
];
const SCENERY: [string, number, number][] = [
  ['oak', 130, GROUND_Y],
  ['fence', 214, GROUND_Y],
  ['mushroom-big', 270, GROUND_Y],
  ['mushroom-small', 300, GROUND_Y],
  ['flowers', 330, GROUND_Y],
  ['bush', 440, GROUND_Y],
  ['crystal', 560, GROUND_Y],
  ['mushroom-small', 600, GROUND_Y],
  ['oak', 720, GROUND_Y],
  ['flowers', 800, GROUND_Y],
  ['fence', 880, GROUND_Y],
  ['fence', 928, GROUND_Y],
  ['mushroom-big', 1010, GROUND_Y],
  ['bush', 1090, GROUND_Y],
  ['crystal', 1160, GROUND_Y],
  ['oak', 1360, GROUND_Y - 64],
  ['flowers', 1240, GROUND_Y - 32],
  ['mushroom-big', 1480, GROUND_Y],
  ['crystal', 1660, GROUND_Y],
  ['oak', 1780, GROUND_Y],
  ['flowers', 1860, GROUND_Y],
];
const GRASS = [60, 190, 360, 480, 650, 770, 960, 1050, 1130, 1450, 1560, 1700, 1840];
const BUTTERFLIES = [240, 610, 1000, 1500];

interface Background {
  strip: Phaser.GameObjects.Blitter;
  frame: string;
  width: number;
  parallax: number;
}

export type SceneMode = 'title' | 'explore';

export interface FoundationSceneOptions {
  reducedMotion: boolean;
  onReady(): void;
  /** The pictures could not be downloaded. */
  onError(): void;
}

function getSprite(id: string): SpriteAsset {
  const sprite = sprites.get(id);
  if (!sprite) throw new Error(`Unknown picture "${id}"`);
  return sprite;
}
const firstFrame = (id: string) => getSprite(id).frames[0] as string;

/** Shows the test map with a camera the player can move. There is no character until Phase 1. */
export class FoundationScene extends Phaser.Scene {
  private mode: SceneMode = 'title';
  private failed = false;
  private pan = createCameraPan();
  private autoDirection = 1;
  private readonly clock = createFixedStep(60, 6);
  private readonly backgrounds: Background[] = [];
  private keys: Record<'left' | 'right' | 'a' | 'd', Phaser.Input.Keyboard.Key> | undefined;

  constructor(private readonly options: FoundationSceneOptions) {
    super('foundation');
  }

  preload() {
    this.load.atlas(ATLAS, atlasUrl, atlasData);
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.failed = true;
      this.options.onError();
    });
  }

  create() {
    if (this.failed) return;
    this.createBackground();
    for (const [id, x, y, parallax] of FLOATING) this.place(id, x, y).setScrollFactor(parallax, 1);
    for (const [id, x, y] of SCENERY) this.place(id, x, y);
    this.createAnimations();

    // One Blitter draws every tile in a single batch
    const terrain = this.add.blitter(0, 0, ATLAS);
    for (const tile of buildTerrain(map)) terrain.create(tile.x, tile.y, firstFrame(tile.assetId));

    this.cameras.main.setBounds(0, 0, map.width, map.height);
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard?.addKeys(
      { left: codes.LEFT, right: codes.RIGHT, a: codes.A, d: codes.D },
      false, // do not block these keys for the rest of the page
    ) as typeof this.keys;
    this.input.addPointer(1);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });
    this.layout();
    this.options.onReady();
  }

  override update(_time: number, deltaMs: number) {
    const maxX = map.width - this.scale.width;
    const direction = this.mode === 'explore' ? this.readDirection() : this.autoPan(maxX);
    const alpha = this.clock.advance(deltaMs, (seconds) => {
      this.pan = stepCameraPan(this.pan, direction, maxX, seconds);
    });
    const x = this.pan.previousX + (this.pan.x - this.pan.previousX) * alpha;
    this.cameras.main.scrollX = Math.round(x);
    for (const { strip, width, parallax } of this.backgrounds) {
      strip.x = -(Math.round(x * parallax) % width);
    }
  }

  setMode(mode: SceneMode) {
    this.mode = mode;
  }

  getCameraX() {
    return this.pan.x;
  }

  private place(id: string, x: number, y: number) {
    const { pivot } = getSprite(id);
    return this.add.image(x, y, ATLAS, firstFrame(id)).setOrigin(pivot.x, pivot.y);
  }

  /**
   * Each layer is a row of copies that slides and wraps around. Phaser's TileSprite is not used:
   * it resizes pictures to a power of two first, which blurs pixel art.
   */
  private createBackground() {
    for (const { assetId, parallax } of map.backgroundLayers) {
      const { width, height } = getSprite(assetId);
      const bottom = assetId === 'sky' ? map.height : GROUND_Y + 8;
      const strip = this.add.blitter(0, bottom - height, ATLAS).setScrollFactor(0, 1);
      this.backgrounds.push({ strip, frame: firstFrame(assetId), width, parallax });
    }
  }

  private createAnimations() {
    for (const { id, frames, frameRate } of foundationAssets.sprites) {
      if (frameRate === null || this.anims.exists(id)) continue;
      this.anims.create({
        key: id,
        frames: frames.map((frame) => ({ key: ATLAS, frame })),
        frameRate,
        repeat: -1,
      });
    }
    GRASS.forEach((x, index) => this.playAnimation('grass', x, GROUND_Y, index));
    BUTTERFLIES.forEach((x, index) => {
      const butterfly = this.playAnimation('butterfly', x, 400, index);
      if (this.options.reducedMotion) return;
      this.tweens.add({ targets: butterfly, x: x + 70, duration: 5200, yoyo: true, repeat: -1 });
      this.tweens.add({
        targets: butterfly,
        y: 372,
        duration: 1300 + index * 170,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    });
  }

  private playAnimation(id: string, x: number, y: number, startFrame: number) {
    const { pivot, frames } = getSprite(id);
    const sprite = this.add.sprite(x, y, ATLAS, firstFrame(id)).setOrigin(pivot.x, pivot.y);
    if (!this.options.reducedMotion)
      sprite.play({ key: id, startFrame: startFrame % frames.length });
    return sprite;
  }

  /** The camera always shows the bottom of the map. Taller screens see more sky. */
  private layout() {
    this.cameras.main.scrollY = map.height - this.scale.height;
    for (const { strip, frame, width } of this.backgrounds) {
      const copies = Math.ceil(this.scale.width / width) + 1;
      for (let i = strip.children.length; i < copies; i++) strip.create(i * width, 0, frame);
    }
  }

  private autoPan(maxX: number): number {
    if (this.options.reducedMotion) return 0;
    if (this.pan.x >= maxX) this.autoDirection = -1;
    if (this.pan.x <= 0) this.autoDirection = 1;
    return this.autoDirection * 0.07;
  }

  /** Keyboard, or holding the left or right half of the screen. */
  private readDirection(): number {
    const { left, right, a, d } = this.keys ?? {};
    const held = (...keys: (Phaser.Input.Keyboard.Key | undefined)[]) =>
      Number(keys.some((key) => key?.isDown));
    let direction = held(right, d) - held(left, a);
    if (direction === 0) {
      const pointer = this.input.manager.pointers.find((item) => item?.isDown);
      if (pointer) direction = pointer.x < this.scale.width / 2 ? -1 : 1;
    }
    return direction;
  }
}
