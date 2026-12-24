import Phaser from 'phaser';
import { FoundationScene, type FoundationSceneOptions, type SceneMode } from './foundation-scene';
import { computeViewport } from './viewport';

/** The only way React talks to the game. No Phaser types leave this folder. */
export interface GameHandle {
  setMode(mode: SceneMode): void;
  setPaused(paused: boolean): void;
  getStatus(): { cameraX: number; width: number; height: number; fps: number };
  destroy(): void;
}

export function createGame(parent: HTMLElement, options: FoundationSceneOptions): GameHandle {
  const measure = () =>
    computeViewport(parent.clientWidth, parent.clientHeight, window.devicePixelRatio || 1);
  const scene = new FoundationScene(options);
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
    input: { activePointers: 2 },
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

  return {
    setMode: (mode) => scene.setMode(mode),
    setPaused: (paused) => (paused ? game.pause() : game.resume()),
    getStatus: () => ({
      cameraX: scene.getCameraX(),
      width: game.scale.width,
      height: game.scale.height,
      fps: game.loop.actualFps,
    }),
    destroy: () => {
      observer.disconnect();
      game.destroy(true);
    },
  };
}

export type { SceneMode };
