import { GROUND_SQUASH, type World } from '@aetheria/game-rules';
import type Phaser from 'phaser';
import { DEPTH } from './depth';
import { frameOf, gamePicture } from './pictures';
import { MELT_MS } from './poses';

/** Shorter stuns come from every hit and need no sign. */
const STARS_FROM_MS = 600;
const BAR = { width: 24, height: 3 };

/**
 * What a player must see in a fight at every quality: where an attack will land, who has seen them,
 * and how much HP a monster has left. The warning is a shape that fills up, not only a colour.
 */
export class FightSigns {
  private readonly area: Phaser.GameObjects.Graphics;
  private readonly edge: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly alerts: Phaser.GameObjects.Image[] = [];
  private readonly stars: Phaser.GameObjects.Image[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.area = scene.add.graphics().setDepth(DEPTH.warning);
    this.edge = scene.add.graphics().setDepth(DEPTH.warningEdge);
    this.bars = scene.add.graphics().setDepth(DEPTH.marker);
  }

  draw({ monsters }: World, timeMs: number) {
    this.area.clear();
    this.edge.clear();
    this.bars.clear();
    monsters.forEach((monster, index) => {
      const { state, stateMs, definition, goal, position, hp } = monster;
      const { windupMs, impactRadius } = definition.attack;
      if (state === 'windup' || state === 'leap') {
        const share = state === 'leap' ? 1 : stateMs / windupMs;
        const [x, y] = [Math.round(goal.x), Math.round(goal.y)];
        const size = impactRadius * 2;
        const flat = GROUND_SQUASH;
        this.area.fillStyle(0xe02848, 0.3).fillEllipse(x, y, size, size * flat, 28);
        this.area.fillStyle(0xff5a4a, 0.5).fillEllipse(x, y, size * share, size * flat * share, 28);
        this.edge.lineStyle(3, 0x5c0f2c, 0.8).strokeEllipse(x, y, size, size * flat, 28);
        this.edge.lineStyle(1, 0xfff2c0, 1).strokeEllipse(x, y, size, size * flat, 28);
      }
      const stars = this.signOf(this.stars, index, 'stun-stars');
      const picture = gamePicture('stun-stars');
      const turn = Math.floor((timeMs / 1000) * (picture.frameRate ?? 0)) % picture.frames;
      stars
        .setVisible(state === 'stunned' && monster.stunMs >= STARS_FROM_MS)
        .setFrame(frameOf(picture, turn))
        .setPosition(Math.round(position.x), Math.round(position.y - 34));
      const alert = this.signOf(this.alerts, index, 'alert');
      alert
        .setVisible(state === 'alert')
        .setPosition(Math.round(position.x), Math.round(position.y - 48));
      const visible = hp < definition.stats.maxHp && !(state === 'dead' && stateMs > MELT_MS);
      if (!visible) return;
      const x = Math.round(position.x - BAR.width / 2);
      const y = Math.round(position.y + 7);
      this.bars.fillStyle(0x1c1838, 0.9).fillRect(x - 1, y - 1, BAR.width + 2, BAR.height + 2);
      const left = Math.ceil((hp / definition.stats.maxHp) * BAR.width);
      this.bars.fillStyle(0xff6a78, 1).fillRect(x, y, left, BAR.height);
      this.bars.fillStyle(0xffc0b0, 1).fillRect(x, y, left, 1);
    });
  }

  private signOf(list: Phaser.GameObjects.Image[], index: number, id: string) {
    const known = list[index];
    if (known) return known;
    const picture = gamePicture(id);
    const image = this.scene.add
      .image(0, 0, picture.texture, frameOf(picture))
      .setDepth(DEPTH.marker);
    list[index] = image;
    return image;
  }
}
