import { gear, heroRig } from '@aetheria/content';
import { layersOf } from '@aetheria/game-rules';
import type { ClassDefinition, WornGear } from '@aetheria/shared';
import type Phaser from 'phaser';
import { addShadow, setMood, type Mood } from './actor-view';
import { ClipClock, type Pose } from './clip-clock';
import { standingDepth } from './depth';
import { hasGear, layerFrame, layerTexture, loadGear } from './pictures';

const SHADOW_SCALE = 0.95;

/**
 * A hero who wears gear: pictures that lie over each other in the order of the rig's table. One clock
 * moves all of them.
 */
export class HeroView {
  private readonly figure: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly clock = new ClipClock();
  private layers: { sprite: string; image: Phaser.GameObjects.Image }[] = [];
  /** What is wanted, and what is shown. They differ while pictures are loading. */
  private wanted: WornGear | null = null;
  private shown: WornGear | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly look: ClassDefinition['look'],
  ) {
    this.shadow = addShadow(scene).setScale(SHADOW_SCALE);
    this.figure = scene.add.container(0, 0);
  }

  /** For tests: the sprites that are on the screen, from back to front. */
  get sprites(): string[] {
    return this.layers.map(({ sprite }) => sprite);
  }

  /** Changes the clothes at once, or as soon as their pictures are here. */
  dress(worn: WornGear) {
    if (worn === this.wanted) return;
    this.wanted = worn;
    const missing = Object.values(worn).filter((id) => !hasGear(this.scene, id));
    if (missing.length === 0) this.wear(worn);
    else
      void loadGear(this.scene, missing).then(() => {
        // Something else may have been put on meanwhile
        if (this.wanted === worn) this.wear(worn);
      });
  }

  private wear(worn: WornGear) {
    this.shown = worn;
    this.figure.removeAll(true);
    this.layers = layersOf(heroRig, this.look, worn, gear).flatMap(({ sprite }) => {
      const texture = layerTexture(sprite);
      // Most gear has nothing behind the body, and pictures can fail to load
      if (!texture || !this.scene.textures.exists(texture)) return [];
      const image = this.scene.add.image(0, 0, texture).setOrigin(heroRig.pivot.x, heroRig.pivot.y);
      this.figure.add(image);
      return [{ sprite, image }];
    });
  }

  /** x, y = the feet. */
  show(pose: Pose, x: number, y: number, deltaMs: number, mood: Mood = 'normal') {
    const clip = heroRig.clips[pose.clip];
    if (!clip) throw new Error(`The rig has no clip "${pose.clip}"`);
    const moment = this.clock.tick(pose, clip, deltaMs);
    for (const { sprite, image } of this.layers) {
      image.setFrame(layerFrame(sprite, moment));
      setMood(image, mood);
    }
    const [px, py] = [Math.round(x), Math.round(y)];
    this.figure.setPosition(px, py).setDepth(standingDepth(y));
    this.shadow.setPosition(px, py);
  }

  /** true while the pictures of new gear are on their way. */
  get loading(): boolean {
    return this.shown !== this.wanted;
  }
}
