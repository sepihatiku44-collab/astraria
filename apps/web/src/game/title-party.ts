import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { actorPicture, frameOf, heroPicture, type Picture } from './pictures';

const IDLE_FRAME_MS = 200;
const CIRCLE_FRAME_MS = 140;
/** Pixels between two heroes. Less on a narrow screen. */
const MAX_SPACING = 82;
const SIDE_MARGIN = 100;

/** The heroes on the title screen. The one in the golden circle can be played. */
export class TitleParty {
  private readonly heroes: { sprite: Phaser.GameObjects.Sprite; picture: Picture }[];
  private readonly circle: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, ground: number) {
    const pictures = [
      heroPicture('arcanist'),
      heroPicture('blade-dancer'),
      actorPicture('warrior-idle'),
      heroPicture('ranger'),
      heroPicture('bloom-priest'),
    ];
    this.heroes = pictures.map((picture) => {
      const sprite = scene.add.sprite(0, ground, picture.texture, frameOf(picture));
      sprite.setOrigin(picture.pivot.x, picture.pivot.y).setDepth(DEPTH.player);
      return { sprite, picture };
    });
    this.circle = scene.add
      .image(0, ground, actorPicture('circle').texture)
      .setBlendMode('ADD')
      .setDepth(DEPTH.aura);
  }

  /** x = middle of the group, in the map. */
  update(visible: boolean, x: number, viewWidth: number, clockMs: number) {
    this.circle.setVisible(visible);
    for (const { sprite } of this.heroes) sprite.setVisible(visible);
    if (!visible) return;
    const middle = (this.heroes.length - 1) / 2;
    const spacing = Math.min(MAX_SPACING, (viewWidth - SIDE_MARGIN) / (this.heroes.length - 1));
    this.heroes.forEach(({ sprite, picture }, index) => {
      const step = Math.floor(clockMs / IDLE_FRAME_MS) + index; // they do not all breathe together
      sprite
        .setFrame(frameOf(picture, step % picture.frames.length))
        .setX(Math.round(x + (index - middle) * spacing));
    });
    const circle = actorPicture('circle');
    const turn = Math.floor(clockMs / CIRCLE_FRAME_MS) % circle.frames.length;
    this.circle.setFrame(frameOf(circle, turn)).setX(Math.round(x));
  }
}
