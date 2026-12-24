import Phaser from 'phaser';
import { Controls, listenToKeyboard, type Action } from './controls';
import type { HudStore } from './hud-store';
import { computeViewport } from './viewport';
import { WorldScene, type GameStatus } from './world-scene';

/** The only way React talks to the game. No Phaser types leave this folder. */
export interface GameHandle {
  /** Starts a fresh run. The player can act. */
  play(): void;
  /** Shows the meadow behind the title. */
  showTitle(): void;
  setPaused(paused: boolean): void;
  /** Stops everything, also drawing. For when the game cannot be seen. */
  setHidden(hidden: boolean): void;
  /** Touch buttons. source names the finger or button that holds the action. */
  press(action: Action, source: string): void;
  release(action: Action, source: string): void;
  respawn(): void;
  setDebug(debug: boolean): void;
  readStatus(): GameStatus & { width: number; height: number; fps: number };
  hud: HudStore;
  destroy(): void;
}

export interface GameOptions {
  reducedMotion: boolean;
  onReady(): void;
  onError(): void;
}

export function createGame(parent: HTMLElement, options: GameOptions): GameHandle {
  const measure = () =>
    computeViewport(parent.clientWidth, parent.clientHeight, window.devicePixelRatio || 1);
  const controls = new Controls();
  const scene = new WorldScene({ ...options, controls });
  const first = measure();

  const game = new Phaser.Game({
    type: Phaser.AUTO, // WebGL, or Canvas on devices without it
    parent,
    width: first.width,
    height: first.height,
    zoom: first.cssZoom,
    scale: { mode: Phaser.Scale.NONE },
    pixelArt: true, // nearest-neighbour filtering and whole-pixel drawing
    backgroundColor: '#1f3f78',
    banner: false,
    audio: { noAudio: true }, // sound arrives in Phase 2
    // Keys and touch buttons go through Controls, so Phaser does not listen to anything
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scene,
  });

  const resize = () => {
    if (parent.clientWidth === 0 || parent.clientHeight === 0) return;
    const { width, height, cssZoom } = measure();
    // Keep this order: Phaser's resize() leaves the old CSS size when the zoom is exactly 1
    game.scale.resize(width, height);
    game.scale.setZoom(cssZoom);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(parent);
  const stopKeyboard = listenToKeyboard(controls, () => scene.canControl());

  return {
    play: () => scene.restart(true),
    showTitle: () => scene.restart(false),
    setPaused: (paused) => scene.setPaused(paused),
    setHidden: (hidden) => {
      controls.releaseAll();
      if (hidden) game.pause();
      else game.resume();
    },
    press: (action, source) => {
      if (scene.canControl()) controls.press(action, source);
    },
    release: (action, source) => controls.release(action, source),
    respawn: () => controls.respawn(),
    setDebug: (debug) => scene.setDebug(debug),
    readStatus: () => ({
      ...scene.takeStatus(),
      width: game.scale.width,
      height: game.scale.height,
      fps: game.loop.actualFps,
    }),
    hud: scene.hud,
    destroy: () => {
      stopKeyboard();
      observer.disconnect();
      game.destroy(true);
    },
  };
}
