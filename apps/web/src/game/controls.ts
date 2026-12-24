import { NO_INPUT, type PlayerInput } from '@astraria/game-rules';
import { ACTIONS, type Action, type Settings } from '../settings/settings';

/**
 * Collects keyboard and touch input between two simulation steps.
 * A quick tap is never lost, even if it starts and ends between two steps.
 */
export class Controls {
  /** Who holds each action down, for example the key "KeyA" and a finger on the joystick. */
  private readonly held = new Map<Action, Set<string>>();
  private readonly pressed = new Set<Action>();
  private wantsRespawn = false;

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

  /** For a lost focus, a pause or a turned phone. Otherwise the player keeps running. */
  releaseAll() {
    this.held.clear();
    this.pressed.clear();
    this.wantsRespawn = false;
  }

  respawn() {
    this.wantsRespawn = true;
  }

  /** Input for the next step. Presses count once, held buttons count until they are released. */
  take(): PlayerInput {
    const isHeld = (action: Action) => (this.held.get(action)?.size ?? 0) > 0;
    const active = (action: Action) => isHeld(action) || this.pressed.has(action);
    const moveX = Number(active('right')) - Number(active('left'));
    const input: PlayerInput = {
      ...NO_INPUT,
      moveX: moveX as PlayerInput['moveX'],
      down: active('down'),
      jumpHeld: isHeld('jump'),
      jump: this.pressed.has('jump'),
      attack: this.pressed.has('attack'),
      skillSlot: this.pressed.has('skill-1') ? 1 : this.pressed.has('skill-2') ? 2 : null,
      respawn: this.wantsRespawn,
    };
    this.pressed.clear();
    this.wantsRespawn = false;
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
