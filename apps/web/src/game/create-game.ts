import type { Appearance, ClassDefinition } from '@astraria/shared';
import Phaser from 'phaser';
import { AudioEngine } from '../audio/audio-engine';
import type { Action } from '../settings/settings';
import type { Journey } from '../journey/journey';
import type { SettingsStore } from '../settings/settings-store';
import { Controls, listenToKeyboard } from './controls';
import type { HudStore } from './hud-store';
import { computeViewport } from './viewport';
import { WorldScene, type GameStatus } from './world-scene';

/** The only way React talks to the game. No Phaser types leave this folder. */
export interface GameHandle {
  /** Everyone who can be played. */
  readonly classes: readonly HeroChoice[];
  /** Who plays now. Someone else than asked for when that class does not exist. */
  classId(): string;
  chooseClass(classId: string): void;
  /** Shows one hero in the colours of the player, for the pages about characters. */
  showHero(classId: string, look: Appearance): void;
  /**
   * Starts as soon as everything for the hero is loaded. Without a journey it is practice: the
   * chosen class with all of its skills, and nothing is kept.
   */
  play(journey: Journey | null): Promise<void>;
  /** The player has read what someone said. */
  endDialogue(): void;
  /** Drinks a potion from the bag. */
  useItem(itemId: string): void;
  /** Shows the meadow behind the title. */
  showTitle(): void;
  setPaused(paused: boolean): void;
  /** A sound of the menus. */
  playSound(id: string): void;
  /** Stops everything, also drawing. For when the game cannot be seen. */
  setHidden(hidden: boolean): void;
  /** Touch buttons. source names the finger or button that holds the action. */
  press(action: Action, source: string): void;
  release(action: Action, source: string): void;
  respawn(): void;
  setDebug(debug: boolean): void;
  readStatus(): GameStatus & {
    width: number;
    height: number;
    fps: number;
    /** State of the sound, and which music and ambience can be heard. */
    sound: string;
  };
  hud: HudStore;
  destroy(): void;
}

export type HeroChoice = Pick<ClassDefinition, 'id' | 'name' | 'summary' | 'skillIds'>;

export interface GameOptions {
  settings: SettingsStore;
  onReady(): void;
  onError(): void;
}

export function createGame(parent: HTMLElement, options: GameOptions): GameHandle {
  const measure = () =>
    computeViewport(parent.clientWidth, parent.clientHeight, window.devicePixelRatio || 1);
  const controls = new Controls();
  const { settings } = options;
  const audio = new AudioEngine();
  const updateVolumes = () => audio.setVolumes(settings.get().volumes);
  updateVolumes();
  const stopVolumes = settings.subscribe(updateVolumes);
  const scene = new WorldScene({ ...options, controls, audio });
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
    audio: { noAudio: true }, // AudioEngine plays the sounds, with loops that have no gap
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
  const stopKeyboard = listenToKeyboard(
    controls,
    () => settings.get().keys,
    () => scene.canControl(),
  );

  return {
    classes: scene.heroes,
    classId: () => scene.classId,
    chooseClass: (classId) => scene.chooseClass(classId),
    showHero: (classId, look) => scene.showHero(classId, look),
    play: (journey) => scene.play(journey),
    endDialogue: () => scene.endDialogue(),
    useItem: (itemId) => controls.useItem(itemId),
    showTitle: () => scene.restart(false),
    setPaused: (paused) => scene.setPaused(paused),
    setHidden: (hidden) => {
      controls.releaseAll();
      audio.setHidden(hidden);
      if (hidden) game.pause();
      else game.resume();
    },
    playSound: (id) => audio.play(id),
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
      sound: [audio.state, ...audio.playing].join(' '),
    }),
    hud: scene.hud,
    destroy: () => {
      stopKeyboard();
      stopVolumes();
      audio.destroy();
      observer.disconnect();
      game.destroy(true);
    },
  };
}
