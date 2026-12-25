import { gear, heroRig } from '@aetheria/content';
import { layersOf } from '@aetheria/game-rules';
import type { Appearance, WornGear } from '@aetheria/shared';
import type Phaser from 'phaser';
import { addShadow, HIDDEN_ALPHA, setMood, type Mood } from './actor-view';
import { AuraView, type AuraStyle, type AuraWish } from './aura-view';
import { ClipClock, type Pose } from './clip-clock';
import { standingDepth } from './depth';
import type { FigurePart } from './dyes';
import type { FigureTextures } from './figure-textures';
import { Ghosts } from './ghosts';
import { hasGear, layerFrame, layerTexture, loadGear } from './pictures';

const SHADOW_SCALE = 0.95;
/** Weapons and capes would hide the face. */
const IN_PORTRAIT = new Set([
  ...['hair-back', 'body', 'clothes', 'costume', 'face', 'hair', 'head-back', 'headgear'],
]);
/** feet = how far below the top of the picture they would be. */
const PORTRAIT = { size: 38, feet: 62 };
const PARTS: Record<string, FigurePart> = {
  ...{ body: 'body', face: 'face', hair: 'hair', 'hair-back': 'hair' },
};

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
  private layers: { sprite: string; texture: string; image: Phaser.GameObjects.Image }[] = [];
  /** What is wanted, and what is shown. They differ while pictures are loading. */
  private wanted: WornGear | null = null;
  private shown: WornGear | null = null;
  private portrait: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private look: Appearance,
    private readonly textures: FigureTextures,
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
    const { face, hair } = this.look;
    const missing = [...Object.values(worn), face, hair].filter((id) => !hasGear(this.scene, id));
    if (missing.length === 0) this.wear(worn);
    else
      void loadGear(this.scene, missing).then(() => {
        // Something else may have been put on meanwhile
        if (this.wanted === worn && this.figure.active) this.wear(worn);
      });
  }

  /** Another face, hair or colour. */
  setLook(look: Appearance) {
    if (look === this.look) return;
    // Rather nobody for a moment than somebody else
    if (!hasGear(this.scene, look.face) && !hasGear(this.scene, look.hair)) this.undress();
    this.look = look;
    const { wanted } = this;
    this.wanted = null;
    if (wanted) this.dress(wanted);
  }

  destroy() {
    this.undress();
    this.ghosts.destroy();
    this.setAura.destroy();
    this.buffAura.destroy();
    this.shadow.destroy();
    this.figure.destroy();
  }

  private undress() {
    for (const { image, texture } of this.layers) {
      image.destroy();
      this.textures.release(texture);
    }
    this.layers = [];
    this.portrait = null;
  }

  private wear(worn: WornGear) {
    this.shown = worn;
    this.undress();
    this.layers = layersOf(heroRig, this.look, worn, gear).flatMap(({ layer, sprite, gearId }) => {
      const atlas = layerTexture(sprite);
      // Most gear has nothing behind the body, and pictures can fail to load
      if (!atlas || !this.scene.textures.exists(atlas)) return [];
      const part = gearId === null ? PARTS[layer] : undefined;
      const texture = part ? this.textures.take(atlas, part, this.look) : atlas;
      const image = this.scene.add.image(0, 0, texture).setOrigin(heroRig.pivot.x, heroRig.pivot.y);
      this.figure.add(image);
      return [{ sprite, texture, image }];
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
    const alpha = mood === 'hidden' ? HIDDEN_ALPHA : 1;
    this.figure.setPosition(px, py).setDepth(standingDepth(y)).setAlpha(alpha);
    this.shadow.setPosition(px, py).setAlpha(alpha);
  }

  /** The head from the front as the address of a picture, or null while it is loading. */
  drawPortrait(): string | null {
    if (this.portrait !== null || this.layers.length === 0 || this.loading) return this.portrait;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PORTRAIT.size;
    const context = canvas.getContext('2d');
    if (!context) return null;
    for (const { layer, sprite } of layersOf(heroRig, this.look, this.wanted ?? {}, gear)) {
      const shown = this.layers.find((entry) => entry.sprite === sprite);
      if (!shown || !IN_PORTRAIT.has(layer)) continue;
      const frame = this.scene.textures.getFrame(shown.texture, `${sprite}-idle-s_0`);
      const { cutX, cutY, cutWidth, cutHeight, x, y, realWidth, realHeight } = frame;
      context.drawImage(
        frame.source.image as CanvasImageSource,
        ...([cutX, cutY, cutWidth, cutHeight] as const),
        Math.round(x - realWidth * heroRig.pivot.x + PORTRAIT.size / 2),
        Math.round(y - realHeight * heroRig.pivot.y + PORTRAIT.feet),
        ...([cutWidth, cutHeight] as const),
      );
    }
    return (this.portrait = canvas.toDataURL());
  }

  /** true while the pictures of new gear are on their way. */
  get loading(): boolean {
    return this.shown !== this.wanted;
  }
}
