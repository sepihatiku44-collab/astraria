import { describe, expect, it } from 'vitest';
import { Controls, NO_GAME_INPUT as NO_INPUT } from './controls';

describe('Controls', () => {
  it('reports nothing at the start', () => expect(new Controls().take()).toEqual(NO_INPUT));

  it('counts a skill once, and goes on attacking while the button is held', () => {
    const controls = new Controls();
    controls.press('skill-1', 'Digit1');
    controls.press('attack', 'Space');
    expect(controls.take()).toMatchObject({ skillSlot: 1, attack: true });
    controls.press('skill-1', 'Digit1'); // key repeat
    expect(controls.take()).toMatchObject({ skillSlot: null, attack: true });
    controls.release('attack', 'Space');
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('dashes once for each press', () => {
    const controls = new Controls();
    controls.press('dash', 'ShiftLeft');
    expect(controls.take().dash).toBe(true);
    expect(controls.take().dash).toBe(false);
  });

  it('does not lose a tap that is shorter than one step', () => {
    const controls = new Controls();
    for (const action of ['attack', 'interact', 'right'] as const) {
      controls.press(action, 'touch');
      controls.release(action, 'touch');
    }
    expect(controls.take()).toMatchObject({ attack: true, interact: true, moveX: 1 });
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('is not faster diagonally', () => {
    const controls = new Controls();
    controls.press('up', 'KeyW');
    controls.press('right', 'KeyD');
    const { moveX, moveY } = controls.take();
    expect(Math.hypot(moveX, moveY)).toBeCloseTo(1);
    expect(moveX).toBeCloseTo(-moveY);
  });

  it('walks slowly with a joystick that is only half pushed', () => {
    const controls = new Controls();
    controls.move(0.3, -0.4);
    expect(controls.take()).toMatchObject({ moveX: 0.3, moveY: -0.4 });
    controls.move(0, 0);
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('keeps moving when one of two sources lets go, and stands still between left and right', () => {
    const controls = new Controls();
    controls.press('left', 'KeyA');
    controls.press('left', 'ArrowLeft');
    controls.release('left', 'ArrowLeft');
    controls.take();
    expect(controls.take().moveX).toBe(-1);
    controls.press('right', 'KeyD');
    expect(controls.take().moveX).toBe(0);
  });

  it('forgets everything on releaseAll', () => {
    const controls = new Controls();
    controls.press('left', 'KeyA');
    controls.move(1, 0);
    controls.respawn();
    controls.releaseAll();
    expect(controls.take()).toEqual(NO_INPUT);
  });
});
