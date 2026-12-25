import { limitToOne, NO_INPUT, type PlayerInput } from '@aetheria/game-rules';
import { ACTIONS, SKILL_ACTIONS, type Action, type Settings } from '../settings/settings';

/** What the player wants, for the rules and for the people of the map. */
export interface GameInput extends PlayerInput {
  /** Talk to someone. */
  interact: boolean;
  /** Use the thing on the quick button. */
  quickItem: boolean;
}
export const NO_GAME_INPUT: Readonly<GameInput> = {
  ...NO_INPUT,
  interact: false,
  quickItem: false,
};

/**
 * Collects keyboard and touch input between two simulation steps.
 * A quick tap is never lost, even if it starts and ends between two steps.
 */
export class Controls {
  /** Who holds each action down, for example the key "KeyA" and a finger on a button. */
  private readonly held = new Map<Action, Set<string>>();
  private readonly pressed = new Set<Action>();
  private stick = { x: 0, y: 0 };
  private wantsRespawn = false;
  private item: string | null = null;

  press(action: Action, source: string) {
    const sources = this.held.get(action) ?? new Set();
    if (sources.has(source)) return; // a held key repeats
    sources.add(source);
    this.held.set(action, sources);
    this.pressed.add(action);
  }

  release(action: Action, source: string) {
    this.held.get(action)?.delete(source);
  }

  /** The joystick, -1 to 1 in both ways. */
  move(x: number, y: number) {
    this.stick = { x, y };
  }

  /** For a lost focus, a pause or a turned phone. Otherwise the player keeps running. */
  releaseAll() {
    this.held.clear();
    this.pressed.clear();
    this.stick = { x: 0, y: 0 };
    this.wantsRespawn = false;
    this.item = null;
  }

  /** Something from the bag. */
  useItem(id: string) {
    this.item = id;
  }

  respawn() {
    this.wantsRespawn = true;
  }

  /** Input for the next step. Presses count once, held keys to walk count until released. */
  take(): GameInput {
    const isHeld = (action: Action) => (this.held.get(action)?.size ?? 0) > 0;
    const active = (action: Action) => Number(isHeld(action) || this.pressed.has(action));
    const keys = { x: active('right') - active('left'), y: active('down') - active('up') };
    const way = limitToOne({ x: keys.x + this.stick.x, y: keys.y + this.stick.y });
    const slot = SKILL_ACTIONS.findIndex((action) => this.pressed.has(action));
    const input: GameInput = {
      moveX: way.x,
      moveY: way.y,
      // Holding the button goes on swinging
      attack: active('attack') === 1,
      skillSlot: slot === -1 ? null : slot + 1,
      dash: this.pressed.has('dash'),
      interact: this.pressed.has('interact'),
      useItem: this.item,
      quickItem: this.pressed.has('item'),
      respawn: this.wantsRespawn,
      aim: null, // The scene knows who is near
    };
    this.pressed.clear();
    this.wantsRespawn = false;
    this.item = null;
    return input;
  }
}

/** Sends keys to the controls while isActive() is true. Returns a function that stops listening. */
export function listenToKeyboard(
  controls: Controls,
  keys: () => Settings['keys'],
  isActive: () => boolean,
): () => void {
  const actionOf = (code: string) => ACTIONS.find((action) => keys()[action].includes(code));
  const onKeyDown = (event: KeyboardEvent) => {
    const action = actionOf(event.code);
    if (event.target instanceof HTMLInputElement) return; // somebody writes
    if (!action || !isActive() || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault(); // Space and arrows would scroll or press a focused button
    controls.press(action, event.code);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const action = actionOf(event.code);
    if (action) controls.release(action, event.code);
  };
  const onBlur = () => controls.releaseAll();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
}
