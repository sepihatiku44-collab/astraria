import type { Point, World } from '@aetheria/game-rules';
import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { frameOf, gamePicture, hasPicture } from './pictures';

/** What flies is drawn in so many directions. See assets-source/vfx/callings.mjs. */
const SHOT_TURNS = 16;
const HAND_HEIGHT = 22;
/** Places on the ground that are seen as long as they last, and how far they may be faint. */
const FIELD_PICTURES: Record<string, { spriteId: string; onlyWaiting: boolean; covers?: true }> = {
  'sanctuary-pulse': { spriteId: 'sanctuary-ground', onlyWaiting: false },
  'snare-trap': { spriteId: 'trap-waits', onlyWaiting: true },
  'deep-well': { spriteId: 'well-field', onlyWaiting: false, covers: true },
  thunderhead: { spriteId: 'storm-field', onlyWaiting: false, covers: true },
  'nine-stars': { spriteId: 'night-field', onlyWaiting: false, covers: true },
  'telling-light': { spriteId: 'telling-field', onlyWaiting: false, covers: true },
  moonwell: { spriteId: 'moonwell-field', onlyWaiting: false, covers: true },
  'dusk-mist': { spriteId: 'mist-field', onlyWaiting: false, covers: true },
};
const FADE_MS = 240;
const LIGHTNING_MS = 260;
/** The lightning takes another way this often. */
const JUMP_MS = 55;

export const shotTurn = ({ x, y }: Point) =>
  ((Math.round((Math.atan2(y, x) / (Math.PI * 2)) * SHOT_TURNS) % SHOT_TURNS) + SHOT_TURNS) %
  SHOT_TURNS;

/** A way with corners between two points. */
function jagged(from: Point, to: Point, rough: number): Point[] {
  const steps = Math.max(2, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 11));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const off = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * rough;
    return {
      x: Math.round(from.x + (to.x - from.x) * t + off),
      y: Math.round(from.y + (to.y - from.y) * t + (off && (Math.random() - 0.5) * rough)),
    };
  });
}

/**
 * Everything that flies or lies there because of an attack. A player must see it at every quality, so
 * it is not a part of the effects that can be left out.
 */
export class AttackViews {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly bolts: Phaser.GameObjects.Graphics;
  private lightnings: { points: Point[]; ways: Point[][]; leftMs: number; jumpMs: number }[] = [];
  private used = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.bolts = scene.add.graphics().setDepth(DEPTH.effect);
  }

  clear() {
    this.lightnings = [];
    this.bolts.clear();
    for (const image of this.images) image.setVisible(false);
  }

  /** points are places on the ground. */
  lightning(points: readonly Point[]) {
    const high = points.map(({ x, y }, i) => ({ x, y: y - (i === 0 ? HAND_HEIGHT : 12) }));
    this.lightnings.push({ points: high, ways: [], leftMs: LIGHTNING_MS, jumpMs: 0 });
  }

  /** aheadMs: how long ago the last step of the rules was. */
  draw({ shots, fields }: World, timeMs: number, aheadMs: number, opacity: number) {
    this.used = 0;
    for (const { skill, position, way, left } of shots) {
      // What spins looks the same from all sides
      const round = `shot-${skill.id}`;
      const id = hasPicture(round) ? round : `${round}-${shotTurn(way)}`;
      if (!skill.shot || !hasPicture(id)) continue;
      const far = Math.min(left, (skill.shot.speed * aheadMs) / 1000);
      this.put(id, timeMs, {
        ...{ x: position.x + way.x * far, y: position.y + way.y * far - HAND_HEIGHT },
        ...{ depth: DEPTH.effect, alpha: 1, additive: false },
      });
    }
    for (const { skill, position, ageMs, waiting, strikesLeft, nextMs } of fields) {
      const look = FIELD_PICTURES[skill.id];
      if (!look || (look.onlyWaiting && !waiting)) continue;
      const endMs = waiting ? FADE_MS : (strikesLeft - 1) * (skill.field?.everyMs ?? 0) + nextMs;
      const alpha = Math.min(1, ageMs / FADE_MS, Math.max(0, endMs) / FADE_MS);
      this.put(look.spriteId, timeMs, {
        ...{ x: position.x, y: position.y, depth: DEPTH.groundLight },
        ...{
          alpha: alpha * Math.max(0.5, opacity) * (look.covers ? 0.65 : 1),
          additive: !look.covers,
        },
      });
    }
    for (const image of this.images.slice(this.used)) image.setVisible(false);
  }

  private put(
    id: string,
    timeMs: number,
    at: { x: number; y: number; depth: number; alpha: number; additive: boolean },
  ) {
    const picture = gamePicture(id);
    let image = this.images[this.used];
    if (!image) this.images.push((image = this.scene.add.image(0, 0, picture.texture)));
    this.used++;
    const frame = Math.floor((timeMs / 1000) * (picture.frameRate ?? 0)) % picture.frames;
    image
      .setTexture(picture.texture, frameOf(picture, frame))
      .setOrigin(picture.pivot.x, picture.pivot.y)
      .setPosition(Math.round(at.x), Math.round(at.y))
      .setBlendMode(at.additive ? 'ADD' : 'NORMAL')
      .setDepth(at.depth)
      .setAlpha(at.alpha)
      .setVisible(true);
  }

  /** Lightning is drawn anew for every place it goes to. */
  update(deltaMs: number, calm: boolean) {
    if (this.lightnings.length === 0) return;
    this.bolts.clear();
    this.lightnings = this.lightnings.filter((one) => (one.leftMs -= deltaMs) > 0);
    for (const one of this.lightnings) {
      one.jumpMs -= deltaMs;
      if (one.ways.length === 0 || (one.jumpMs <= 0 && !calm)) {
        one.jumpMs = JUMP_MS;
        const pairs = one.points.slice(1).map((to, i) => [one.points[i] ?? to, to] as const);
        one.ways = pairs.flatMap(([from, to]) => [jagged(from, to, 14), jagged(from, to, 26)]);
      }
      const strong = Math.min(1, one.leftMs / 140);
      one.ways.forEach((way, i) => {
        const thin = i % 2 === 1;
        for (const [width, colour, alpha] of thin
          ? ([[1, 0x8cc8ff, 0.7]] as const)
          : ([
              [7, 0x1f62e0, 0.28],
              [4, 0x4aa8ff, 0.7],
              [2, 0xf4fdff, 1],
            ] as const))
          this.bolts.lineStyle(width, colour, alpha * strong).strokePoints(way);
      });
    }
  }
}
