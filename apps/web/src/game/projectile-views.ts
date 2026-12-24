import type { Projectile } from '@astraria/game-rules';
import type { VfxDefinition } from '@astraria/shared';
import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { frameOf, gamePicture } from './pictures';
import type { Motes } from './vfx/motes';

const TRAIL_EVERY_MS = 28;
const SINK_MS = 70;

/** Shows what flies: arrows, bolts of magic. The pictures are used again. */
export class ProjectileViews {
  private readonly pool: Phaser.GameObjects.Image[] = [];
  private trailAtMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly motes: Motes,
  ) {}

  clear() {
    for (const image of this.pool) image.setVisible(false);
  }

  /** alpha = how far the picture is between the last two steps of the rules. */
  update(
    projectiles: readonly Projectile[],
    alpha: number,
    clockMs: number,
    definitionOf: (attackId: string) => VfxDefinition | null,
  ) {
    const leavesTrail = clockMs >= this.trailAtMs;
    if (leavesTrail) this.trailAtMs = clockMs + TRAIL_EVERY_MS;
    let used = 0;
    for (const { attackId, strike, facing, x, y, previousX, ageMs } of projectiles) {
      const look = definitionOf(attackId)?.projectile;
      if (!look) continue;
      const picture = gamePicture(look.spriteId);
      const image = this.pool[used] ?? this.scene.add.image(0, 0, picture.texture);
      this.pool[used++] = image;
      const { hitbox } = strike;
      const middleX = previousX + (x - previousX) * alpha + facing * (hitbox.x + hitbox.width / 2);
      const above = look.startsAbove * Math.exp(-ageMs / SINK_MS);
      const middleY = y + hitbox.y + hitbox.height / 2 - above;
      const frame = Math.floor((clockMs / 1000) * (picture.frameRate ?? 0)) % picture.frames.length;
      image
        .setTexture(picture.texture, frameOf(picture, frame))
        .setOrigin(picture.pivot.x, picture.pivot.y)
        .setFlipX(facing === -1)
        .setBlendMode('ADD')
        .setDepth(DEPTH.effect)
        .setPosition(Math.round(middleX), Math.round(middleY))
        .setVisible(true);
      if (!leavesTrail || !look.trailId) continue;
      this.motes.add({
        spriteId: look.trailId,
        x: middleX - facing * 10,
        y: middleY + (Math.random() - 0.5) * 10,
        vx: -facing * (20 + Math.random() * 50),
        vy: (Math.random() - 0.5) * 40,
        gravity: 0,
        lifeMs: 220 + Math.random() * 200,
        sway: 0,
      });
    }
    for (const image of this.pool.slice(used)) image.setVisible(false);
  }
}
