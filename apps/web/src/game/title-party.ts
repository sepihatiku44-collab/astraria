import type { ClassDefinition } from '@astraria/shared';
import type Phaser from 'phaser';
import type { Pose, Poses } from './actor-poses';
import { DEPTH } from './depth';
import { frameOf, gamePicture } from './pictures';

const CIRCLE_ID = 'gold-circle';
/** Pixels between two heroes. Less on a narrow screen. */
const MAX_SPACING = 86;
const SIDE_MARGIN = 100;
/** How long the chosen hero shows a move. */
const MOVE_MS = 760;
/** The others stand back a little. */
const REST_TINT = 0x9aa2c8;

/** The heroes on the title screen. The one in the golden circle was chosen. */
export class TitleParty {
  private readonly heroes: { sprite: Phaser.GameObjects.Sprite; hero: ClassDefinition }[];
  private readonly circle: Phaser.GameObjects.Image;
  private chosenId = '';
  private sinceChoiceMs = MOVE_MS;
  private alone = false;

  constructor(
    scene: Phaser.Scene,
    ground: number,
    heroes: readonly ClassDefinition[],
    private readonly poses: Poses,
  ) {
    this.heroes = heroes.map((hero) => {
      const { texture, pivot } = gamePicture(`${hero.id}-idle`);
      const sprite = scene.add.sprite(0, ground, texture);
      sprite.setOrigin(pivot.x, pivot.y).setDepth(DEPTH.player);
      return { sprite, hero };
    });
    this.circle = scene.add
      .image(0, ground, gamePicture(CIRCLE_ID).texture)
      .setBlendMode('ADD')
      .setDepth(DEPTH.aura);
  }

  /** alone = only this hero, for the pages about one character. */
  choose(classId: string, alone = false) {
    if (classId !== this.chosenId) this.sinceChoiceMs = 0;
    this.chosenId = classId;
    this.alone = alone;
  }

  /** x = middle of the group, in the map. */
  update(visible: boolean, x: number, viewWidth: number, clockMs: number, deltaMs: number) {
    this.circle.setVisible(visible);
    for (const { sprite } of this.heroes) sprite.setVisible(visible);
    if (!visible) return;
    this.sinceChoiceMs += deltaMs;
    const middle = (this.heroes.length - 1) / 2;
    const spacing = Math.min(MAX_SPACING, (viewWidth - SIDE_MARGIN) / (this.heroes.length - 1));
    this.heroes.forEach(({ sprite, hero }, index) => {
      const chosen = hero.id === this.chosenId;
      const place = Math.round(this.alone ? x : x + (index - middle) * spacing);
      sprite.setVisible(chosen || !this.alone);
      // They do not all breathe together
      this.show(
        sprite,
        chosen ? this.chosenPose(hero, clockMs) : this.idle(hero, clockMs + index * 310),
      );
      sprite.setX(place).setTint(chosen ? 0xffffff : REST_TINT);
      if (chosen) {
        const { spriteId, frame } = this.poses.loop(CIRCLE_ID, clockMs);
        this.circle.setFrame(frameOf(gamePicture(spriteId), frame)).setX(place);
      }
    });
  }

  private idle({ id }: ClassDefinition, clockMs: number): Pose {
    return this.poses.loop(`${id}-idle`, clockMs);
  }

  /** The last hit of the combo, then a normal stand. */
  private chosenPose(hero: ClassDefinition, clockMs: number): Pose {
    const move = hero.combo.at(-1)?.animationId;
    if (!move || this.sinceChoiceMs >= MOVE_MS) return this.idle(hero, clockMs);
    return this.poses.once(move, this.sinceChoiceMs, MOVE_MS);
  }

  private show(sprite: Phaser.GameObjects.Sprite, { spriteId, frame }: Pose) {
    sprite.setFrame(frameOf(gamePicture(spriteId), frame));
  }
}
