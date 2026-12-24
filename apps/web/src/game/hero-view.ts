import { gear, heroRig } from '@aetheria/content';
import { layersOf } from '@aetheria/game-rules';
import type { ClassDefinition, WornGear } from '@aetheria/shared';
import type Phaser from 'phaser';
import { addShadow, setMood, type Mood } from './actor-view';
import { AuraView, type AuraStyle, type AuraWish } from './aura-view';
import { ClipClock, type Pose } from './clip-clock';
import { standingDepth } from './depth';
import { Ghosts } from './ghosts';
import { hasGear, layerFrame, layerTexture, loadGear } from './pictures';

const SHADOW_SCALE = 0.95;

/** One aura of each kind at most, so a hero never disappears in light. */
export interface Auras {
  set: AuraWish | null;
  buff: AuraWish | null;
}

/**
 * A hero who wears gear: pictures that lie over each other in the order of the rig's table. One clock
 * moves all of them.
 */
export class HeroView {
  private readonly figure: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly setAura: AuraView;
  private readonly buffAura: AuraView;
  readonly ghosts: Ghosts;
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
    this.ghosts = new Ghosts(scene);
    this.setAura = new AuraView(scene, this.figure);
    this.buffAura = new AuraView(scene, this.figure);
  }

  /** For tests: the sprites that are on the screen, from back to front. */
  get sprites(): string[] {
    return this.layers.map(({ sprite }) => sprite);
  }

  /** For tests: the auras that can be seen. */
  get auras(): string[] {
    return [this.setAura.shown, this.buffAura.shown].filter((id) => id !== null);
  }

  /** Leaves a pale copy behind. */
  leaveGhost(tint: number) {
    const { x, y } = this.figure;
    this.ghosts.leave(
      this.layers.map(({ image }) => image),
      ...([x, y, tint] as const),
    );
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
    for (const { image } of this.layers) image.destroy();
    this.layers = layersOf(heroRig, this.look, worn, gear).flatMap(({ sprite }) => {
      const texture = layerTexture(sprite);
      // Most gear has nothing behind the body, and pictures can fail to load
      if (!texture || !this.scene.textures.exists(texture)) return [];
      const image = this.scene.add.image(0, 0, texture).setOrigin(heroRig.pivot.x, heroRig.pivot.y);
      this.figure.add(image);
      return [{ sprite, image }];
    });
    this.setAura.arrange();
    this.buffAura.arrange();
  }

  /** The light around the figure. Call it after show(). */
  shine({ set, buff }: Auras, x: number, y: number, deltaMs: number, style: AuraStyle) {
    const [px, py] = [Math.round(x), Math.round(y)];
    // A set steps back while a buff is there, because the buff matters in a fight
    this.setAura.show(set && { ...set, strength: buff ? 0.45 : 1 }, px, py, deltaMs, style);
    this.buffAura.show(buff, px, py, deltaMs, style);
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
    this.setAura.turn(['nw', 'n', 'ne'].includes(pose.direction));
    const [px, py] = [Math.round(x), Math.round(y)];
    this.figure.setPosition(px, py).setDepth(standingDepth(y));
    this.shadow.setPosition(px, py);
  }

  /** true while the pictures of new gear are on their way. */
  get loading(): boolean {
    return this.shown !== this.wanted;
  }
}
