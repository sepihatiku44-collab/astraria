import type { MapDefinition } from '@aetheria/shared';
import type Phaser from 'phaser';
import { DEPTH, standingDepth } from './depth';
import { frameOf, gamePicture, GROUND_KEY, WATER_KEY, type Picture } from './pictures';
import type { Effects } from './vfx/effects';
import { moteFrom, type MoteShape } from './vfx/motes';
import type { VfxQuality } from './vfx/quality';

interface PropView {
  propId: string;
  picture: Picture;
  image: Phaser.GameObjects.Image;
}

/** Tall things that would hide the hero. */
const HIDING = /^(tree|palm|cottage|stall|garden-gate)/;
const SEE_THROUGH = 0.42;
const FADE_PER_SECOND = 4;

const PETALS: MoteShape = {
  spriteIds: ['mote-petal'],
  pattern: 'fall',
  speed: [14, 26],
  lifeMs: [2600, 4200],
  gravity: 0,
};
const WELL_LIGHTS: MoteShape = {
  spriteIds: ['mote-lumen', 'mote-gem'],
  pattern: 'rise',
  speed: [12, 30],
  lifeMs: [1100, 2100],
  gravity: 0,
};

/** The ground, the water and everything that stands on the map. */
export class MapView {
  private readonly waters: Phaser.GameObjects.TileSprite[];
  private readonly props: PropView[];
  private readonly glows: Phaser.GameObjects.Image[] = [];
  private readonly petalTrees: { x: number; y: number }[];
  private readonly wells: { x: number; y: number }[];
  private timeMs = 0;
  private nextMoteMs = 0;

  constructor(
    scene: Phaser.Scene,
    map: MapDefinition,
    private readonly effects: Effects,
  ) {
    const width = (map.ground[0]?.length ?? 0) * map.tileSize;
    const height = map.ground.length * map.tileSize;
    const water = (alpha: number) =>
      scene.add
        .tileSprite(0, 0, width, height, WATER_KEY)
        .setOrigin(0)
        .setDepth(DEPTH.water)
        .setAlpha(alpha);
    // Two layers that move against each other make waves that never repeat
    this.waters = [water(1), water(0.35).setBlendMode('ADD')];
    scene.add.image(0, 0, GROUND_KEY).setOrigin(0).setDepth(DEPTH.ground);
    this.props = map.props.map(({ propId, x, y }) => {
      const picture = gamePicture(`prop-${propId}`);
      const image = scene.add
        .image(x, y, picture.texture, frameOf(picture))
        .setOrigin(picture.pivot.x, picture.pivot.y)
        .setDepth(standingDepth(y));
      return { propId, picture, image };
    });
    const placesOf = (id: string) => map.props.filter(({ propId }) => propId === id);
    this.petalTrees = placesOf('tree-blossom');
    this.wells = placesOf('lumen-well');
    const glow = (id: string, x: number, y: number, scale: number) => {
      const picture = gamePicture(id);
      this.glows.push(
        scene.add
          .image(x, y, picture.texture, frameOf(picture))
          .setBlendMode('ADD')
          .setScale(scale)
          .setDepth(DEPTH.effect - 1),
      );
    };
    for (const { x, y } of placesOf('lamp')) glow('lamp-glow', x, y - 54, 0.8);
    for (const { x, y } of this.wells) glow('lumen-glow', x, y - 44, 1.7);
  }

  /** hero = the feet of the player, view = what the camera shows. */
  update(deltaMs: number, hero: { x: number; y: number }, quality: VfxQuality, calm: boolean) {
    this.timeMs += deltaMs;
    const seconds = this.timeMs / 1000;
    const [front, back] = this.waters;
    front?.setTilePosition(Math.round(seconds * 5), Math.round(seconds * 3));
    back
      ?.setTilePosition(Math.round(-seconds * 4) + 40, Math.round(seconds * 6))
      .setVisible(quality.extras);
    for (const { propId, picture, image } of this.props) {
      if (picture.frames > 1) {
        const frame = Math.floor(seconds * (picture.frameRate ?? 1)) % picture.frames;
        image.setFrame(frameOf(picture, frame));
      }
      if (!HIDING.test(propId)) continue;
      // Behind it: above its foot, below its top, and not beside it
      const hides =
        hero.y < image.y &&
        hero.y > image.y - image.height * image.originY + 14 &&
        Math.abs(hero.x - image.x) < image.width * 0.42;
      const target = hides ? SEE_THROUGH : 1;
      const step = (FADE_PER_SECOND * deltaMs) / 1000;
      if (image.alpha < target) image.setAlpha(Math.min(target, image.alpha + step));
      else if (image.alpha > target) image.setAlpha(Math.max(target, image.alpha - step));
    }
    const pulse = calm ? 0.8 : 0.8 + 0.12 * Math.sin(seconds * 2);
    for (const image of this.glows) image.setAlpha(pulse);
    if (calm || !quality.livingDecoration) return;
    this.nextMoteMs -= deltaMs;
    if (this.nextMoteMs > 0) return;
    this.nextMoteMs = 170;
    const near = ({ x, y }: { x: number; y: number }) =>
      Math.abs(x - hero.x) < 400 && Math.abs(y - hero.y) < 320;
    const spread = (size: number) => (Math.random() - 0.5) * size;
    for (const { x, y } of this.wells.filter(near)) {
      this.effects.motes.add(moteFrom(WELL_LIGHTS, x + spread(56), y - 20 + spread(12)));
    }
    for (const { x, y } of this.petalTrees.filter(near)) {
      if (Math.random() > 0.3) continue;
      this.effects.motes.add(moteFrom(PETALS, x + spread(70), y - 50 + spread(30)));
    }
  }
}
