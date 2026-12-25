import type { Appearance, GearSlot, WornGear } from '@aetheria/shared';
import Phaser from 'phaser';
import { AudioEngine } from '../audio/audio-engine';
import type { Action } from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { Controls, listenToKeyboard } from './controls';
import type { HudStore } from './hud-store';
import { computeViewport } from './viewport';
import type { GameSource } from './game-source';
import { WorldScene, type GameStatus, type MirrorClip } from './world-scene';

export type { GameSource, MirrorClip };

/** The only way React talks to the game. No Phaser types leave this folder. */
export interface GameHandle {
  /** Goes into the world of a server, or into a new one on this device. */
  play(source: GameSource): void;
  /** A new game on this device. Nothing of it is kept. */
  practice(classId: string): void;
  /** A hero in front of the camera, who is made or chosen. worn: null = the first clothes. */
  showHero(classId: string, look: Appearance, worn: WornGear | null): void;
  /** What somebody said, over their head. */
  say(playerId: string, text: string): void;
  /** The player has read what someone said. agreed = accepts the quest, or takes the reward. */
  endDialogue(agreed?: boolean): void;
  /** Shows the town behind the title. */
  showTitle(): void;
  setPaused(paused: boolean): void;
  /** A sound of the menus. */
  playSound(id: string): void;
  /** Touch buttons. source names the finger or button that holds the action. */
  press(action: Action, source: string): void;
  release(action: Action, source: string): void;
  /** The joystick, -1 to 1 in both ways. */
  move(x: number, y: number): void;
  respawn(): void;
  /** Uses up something from the bag. */
  useItem(itemId: string): void;
  /** The wardrobe: the world waits, and the hero stands in front of the camera. */
  setMirror(open: boolean): void;
  /** Turns the hero there, in steps of an eighth. */
  turnMirror(steps: number): void;
  showInMirror(clip: MirrorClip): void;
  wear(gearId: string): void;
  takeOff(slot: GearSlot): void;
  /** Uses the strength of found gear. show = its look goes on as well. */
  arm(gearId: string, show: boolean): void;
  disarm(slot: GearSlot): void;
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
    backgroundColor: '#14324c',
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
  // Another tab or a phone call: no sound, and Phaser stops by itself
  const onVisibility = () => {
    controls.releaseAll();
    audio.setHidden(document.hidden);
  };
  document.addEventListener('visibilitychange', onVisibility);
  const observer = new ResizeObserver(resize);
  observer.observe(parent);
  const stopKeyboard = listenToKeyboard(
    controls,
    () => settings.get().keys,
    () => scene.canControl(),
  );

  return {
    play: (source) => scene.play(source),
    practice: (classId) => scene.practice(classId),
    showHero: (classId, look, worn) => scene.showHero(classId, look, worn),
    say: (playerId, text) => scene.say(playerId, text),
    endDialogue: (agreed) => scene.endDialogue(agreed),
    showTitle: () => scene.showTitle(),
    setPaused: (paused) => scene.setPaused(paused),
    playSound: (id) => audio.play(id),
    press: (action, source) => {
      if (scene.canControl()) controls.press(action, source);
    },
    release: (action, source) => controls.release(action, source),
    move: (x, y) => {
      if (scene.canControl()) controls.move(x, y);
    },
    respawn: () => controls.respawn(),
    useItem: (itemId) => {
      if (scene.canControl()) controls.useItem(itemId);
    },
    setMirror: (open) => scene.setMirror(open),
    turnMirror: (steps) => scene.turnMirror(steps),
    showInMirror: (clip) => scene.showInMirror(clip),
    wear: (gearId) => scene.wear(gearId),
    takeOff: (slot) => scene.takeOff(slot),
    arm: (gearId, show) => scene.arm(gearId, show),
    disarm: (slot) => scene.disarm(slot),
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
      document.removeEventListener('visibilitychange', onVisibility);
      stopVolumes();
      audio.destroy();
      observer.disconnect();
      game.destroy(true);
    },
  };
}
