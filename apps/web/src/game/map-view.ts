import type { MapDefinition } from '@astraria/shared';
import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { frameOf, mapPicture } from './pictures';
import { buildTerrain } from './terrain';

interface Background {
  strip: Phaser.GameObjects.Blitter;
  frame: string;
  width: number;
  parallax: number;
}

/** Draws one map from its data. It has no game rules. */
export class MapView {
  private readonly backgrounds: Background[] = [];
  private readonly animated: Phaser.GameObjects.Sprite[] = [];
  private readonly flying: Phaser.GameObjects.Sprite[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: MapDefinition,
  ) {
    this.createBackgrounds();
    map.decorations.forEach((item, index) => {
      const picture = mapPicture(item.assetId);
      const image = scene.add
        .sprite(item.x, item.y, picture.texture, frameOf(picture))
        .setOrigin(picture.pivot.x, picture.pivot.y)
        .setScrollFactor(item.parallax, 1)
        .setDepth(item.layer === 'front' ? DEPTH.foreground : DEPTH.decoration);
      if (picture.frameRate !== null) {
        image.play({
          key: this.animation(item.assetId),
          startFrame: index % picture.frames.length,
        });
        this.animated.push(image);
      }
      if (item.motion === 'flutter') this.flutter(image, index % 7);
    });

    // One Blitter draws every tile in a single batch
    const terrain = scene.add
      .blitter(0, 0, mapPicture(`${map.tilesets.ground}-deep`).texture)
      .setDepth(DEPTH.terrain);
    for (const tile of buildTerrain(map)) {
      terrain.create(tile.x, tile.y, frameOf(mapPicture(tile.assetId)));
    }
  }

  /** Grass and crystals stand still, and butterflies are gone, when moves is false. */
  setLiving(moves: boolean) {
    for (const sprite of this.animated) {
      if (moves) sprite.anims.resume();
      else sprite.anims.pause();
    }
    for (const sprite of this.flying) sprite.setVisible(moves);
  }

  /** Adds copies when the screen gets wider. */
  layout(viewWidth: number) {
    for (const { strip, frame, width } of this.backgrounds) {
      const copies = Math.ceil(viewWidth / width) + 1;
      for (let i = strip.children.length; i < copies; i++) strip.create(i * width, 0, frame);
    }
  }

  scrollTo(cameraX: number) {
    for (const { strip, width, parallax } of this.backgrounds) {
      strip.x = -(Math.round(cameraX * parallax) % width);
    }
  }

  /**
   * Each layer is a row of copies that slides and wraps around. Phaser's TileSprite is not used:
   * it resizes pictures to a power of two first, which blurs pixel art.
   */
  private createBackgrounds() {
    // The hills stand a little behind the lowest ground, the sky reaches the bottom
    const horizon = Math.max(...this.map.solids.map(({ y }) => y)) - 24;
    for (const { assetId, parallax } of this.map.backgroundLayers) {
      const picture = mapPicture(assetId);
      const bottom = picture.height >= this.map.height ? this.map.height : horizon;
      const strip = this.scene.add
        .blitter(0, bottom - picture.height, picture.texture)
        .setScrollFactor(0, 1)
        .setDepth(DEPTH.background);
      this.backgrounds.push({ strip, frame: frameOf(picture), width: picture.width, parallax });
    }
  }

  private animation(assetId: string): string {
    const { texture, frames, frameRate } = mapPicture(assetId);
    const key = `map-${assetId}`;
    if (!this.scene.anims.exists(key)) {
      this.scene.anims.create({
        key,
        frames: frames.map((frame) => ({ key: texture, frame })),
        frameRate: frameRate ?? 1,
        repeat: -1,
      });
    }
    return key;
  }

  /** Flies slowly around its place. */
  private flutter(sprite: Phaser.GameObjects.Sprite, index: number) {
    this.flying.push(sprite);
    const { x, y } = sprite;
    const loop = { targets: sprite, yoyo: true, repeat: -1 };
    this.scene.tweens.add({ ...loop, x: x + 70, duration: 5200 });
    this.scene.tweens.add({
      ...loop,
      y: y - 30,
      duration: 1300 + index * 170,
      ease: 'Sine.easeInOut',
    });
  }
}
