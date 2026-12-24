import type Phaser from 'phaser';
import { DEPTH } from './depth';

const FONT = "'Pixelify Sans', system-ui, sans-serif";
const ABOVE = 66;
const BUBBLE_ABOVE = 80;
const BUBBLE_WIDTH = 132;
const BUBBLE_MS = 2600;
const MS_PER_LETTER = 55;

/** The name over somebody's head, and what they have just said. */
export class NamePlate {
  private readonly name: Phaser.GameObjects.Text;
  private readonly bubble: Phaser.GameObjects.Text;
  private bubbleMs = 0;

  constructor(scene: Phaser.Scene, name: string, own: boolean) {
    const style = { fontFamily: FONT, stroke: '#1d1b3a', strokeThickness: 3, resolution: 2 };
    this.name = scene.add
      .text(0, 0, name, { ...style, fontSize: '10px', color: own ? '#fff0b0' : '#e6f4ff' })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.marker);
    this.bubble = scene.add
      .text(0, 0, '', {
        ...{ fontFamily: FONT, fontSize: '10px', color: '#2a2348', resolution: 2 },
        ...{ backgroundColor: '#fff6e0', padding: { x: 5, y: 3 }, align: 'center' as const },
        wordWrap: { width: BUBBLE_WIDTH, useAdvancedWrap: true },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.number)
      .setVisible(false);
  }

  say(text: string) {
    this.bubble.setText(text).setVisible(true);
    this.bubbleMs = BUBBLE_MS + text.length * MS_PER_LETTER;
  }

  /** x, y = the feet. */
  show(x: number, y: number, deltaMs: number, visible = true) {
    this.name.setPosition(Math.round(x), Math.round(y - ABOVE)).setVisible(visible);
    this.bubbleMs = Math.max(0, this.bubbleMs - deltaMs);
    this.bubble
      .setPosition(Math.round(x), Math.round(y - BUBBLE_ABOVE))
      .setVisible(visible && this.bubbleMs > 0);
  }

  destroy() {
    this.name.destroy();
    this.bubble.destroy();
  }
}
