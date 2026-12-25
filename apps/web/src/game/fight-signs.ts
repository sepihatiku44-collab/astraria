import { GROUND_SQUASH, type Point, type World } from '@aetheria/game-rules';
import Phaser from 'phaser';
import { DEPTH, standingDepth } from './depth';
import { frameOf, gamePicture } from './pictures';
import { MELT_MS } from './poses';

const ROUND_STEPS = 8;

/** Everything on the ground that is nearer to the line than radius. The ground is seen flat. */
function laneAround(from: Point, to: Point, radius: number) {
  const way = Math.atan2((to.y - from.y) / GROUND_SQUASH, to.x - from.x);
  const end = ({ x, y }: Point, turn: number) =>
    Array.from({ length: ROUND_STEPS + 1 }, (_, i) => {
      const angle = way + turn + (i / ROUND_STEPS - 0.5) * Math.PI;
      return new Phaser.Math.Vector2(
        x + Math.cos(angle) * radius,
        y + Math.sin(angle) * radius * GROUND_SQUASH,
      );
    });
  return [...end(to, 0), ...end(from, Math.PI)];
}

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
  /** Around the feet of who cannot leave, or only slowly. */
  private readonly holds: Phaser.GameObjects.Image[] = [];
  /** A broken shield: every hit on it is stronger. */
  private readonly guards: Phaser.GameObjects.Image[] = [];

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
      const { state, stateMs, definition, goal, strikeFrom, position, hp } = monster;
      const { windupMs, impactRadius } = definition.attack;
      if (state === 'windup' || state === 'strike') {
        const share = state === 'strike' ? 1 : stateMs / windupMs;
        if (definition.attack.kind === 'charge') {
          this.drawLane(state === 'strike' ? strikeFrom : position, goal, impactRadius, share);
        } else this.drawCircle(goal, impactRadius, share);
      }
      const stars = this.signOf(this.stars, index, 'stun-stars');
      const picture = gamePicture('stun-stars');
      const turn = Math.floor((timeMs / 1000) * (picture.frameRate ?? 0)) % picture.frames;
      stars
        .setVisible(state === 'stunned' && monster.stunMs >= STARS_FROM_MS)
        .setFrame(frameOf(picture, turn))
        .setPosition(Math.round(position.x), Math.round(position.y - 34));
      const open = gamePicture('guard-open');
      const crack = Math.floor((timeMs / 1000) * (open.frameRate ?? 0)) % open.frames;
      this.signOf(this.guards, index, 'guard-open')
        .setVisible(monster.broken !== null && state !== 'dead')
        .setFrame(frameOf(open, crack))
        .setOrigin(open.pivot.x, open.pivot.y)
        .setPosition(Math.round(position.x - 21), Math.round(position.y + 18));
      const holds = this.signOf(this.holds, index, 'hold-vines');
      const hold = gamePicture(monster.slow?.share === 0 ? 'hold-vines' : 'hold-frost');
      const still = Math.floor((timeMs / 1000) * (hold.frameRate ?? 0)) % hold.frames;
      holds
        .setVisible(monster.slow !== null && state !== 'dead')
        .setTexture(hold.texture, frameOf(hold, still))
        .setOrigin(hold.pivot.x, hold.pivot.y)
        .setPosition(Math.round(position.x), Math.round(position.y))
        .setDepth(standingDepth(position.y) + 0.5);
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
    // Signs that are left over from a map with more monsters
    for (const list of [this.stars, this.alerts, this.holds, this.guards])
      for (const image of list.slice(monsters.length)) image.setVisible(false);
  }

  private drawCircle(goal: Point, radius: number, share: number) {
    const [x, y] = [Math.round(goal.x), Math.round(goal.y)];
    const [size, flat] = [radius * 2, GROUND_SQUASH];
    this.area.fillStyle(0xe02848, 0.3).fillEllipse(x, y, size, size * flat, 28);
    this.area.fillStyle(0xff5a4a, 0.5).fillEllipse(x, y, size * share, size * flat * share, 28);
    this.edge.lineStyle(3, 0x5c0f2c, 0.8).strokeEllipse(x, y, size, size * flat, 28);
    this.edge.lineStyle(1, 0xfff2c0, 1).strokeEllipse(x, y, size, size * flat, 28);
  }

  /** A way with round ends that fills up in the direction of the charge. */
  private drawLane(from: Point, goal: Point, radius: number, share: number) {
    const until = { x: from.x + (goal.x - from.x) * share, y: from.y + (goal.y - from.y) * share };
    const all = laneAround(from, goal, radius);
    this.area.fillStyle(0xe02848, 0.3).fillPoints(all, true);
    this.area.fillStyle(0xff5a4a, 0.5).fillPoints(laneAround(from, until, radius), true);
    this.edge.lineStyle(3, 0x5c0f2c, 0.8).strokePoints(all, true);
    this.edge.lineStyle(1, 0xfff2c0, 1).strokePoints(all, true);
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
