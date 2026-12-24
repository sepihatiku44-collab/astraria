import { describe, expect, it } from 'vitest';
import { Controls, NO_GAME_INPUT as NO_INPUT } from './controls';

describe('Controls', () => {
  it('reports nothing at the start', () => expect(new Controls().take()).toEqual(NO_INPUT));

  it('counts a press once and a hold until release', () => {
    const controls = new Controls();
    controls.press('jump', 'Space');
    expect(controls.take()).toMatchObject({ jump: true, jumpHeld: true });
    expect(controls.take()).toMatchObject({ jump: false, jumpHeld: true });
    controls.press('jump', 'Space'); // key repeat
    expect(controls.take()).toMatchObject({ jump: false, jumpHeld: true });
    controls.release('jump', 'Space');
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('does not lose a tap that is shorter than one step', () => {
    const controls = new Controls();
    for (const action of ['attack', 'skill-1', 'right'] as const) {
      controls.press(action, 'touch');
      controls.release(action, 'touch');
    }
    expect(controls.take()).toMatchObject({ attack: true, skillSlot: 1, moveX: 1 });
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('tells the two skills apart', () => {
    const controls = new Controls();
    controls.press('skill-2', 'Digit2');
    expect(controls.take().skillSlot).toBe(2);
    expect(controls.take().skillSlot).toBeNull();
    controls.press('skill-1', 'Digit1');
    expect(controls.take().skillSlot).toBe(1);
  });

  it('knows the quick potions, a potion from the bag, and the key to talk', () => {
    const controls = new Controls();
    controls.press('item-2', 'Digit4');
    controls.press('interact', 'KeyE');
    expect(controls.take()).toMatchObject({ useItemId: 'moondew-potion', interact: true });
    controls.useItem('sunpetal-potion');
    expect(controls.take()).toMatchObject({ useItemId: 'sunpetal-potion', interact: false });
    controls.release('item-2', 'Digit4');
    controls.release('interact', 'KeyE');
    expect(controls.take()).toEqual(NO_INPUT);
  });

  it('keeps moving when one of two sources lets go', () => {
    const controls = new Controls();
    controls.press('left', 'KeyA');
    controls.press('left', 'stick');
    controls.release('left', 'stick');
    controls.take();
    expect(controls.take().moveX).toBe(-1);
  });

  it('stands still when left and right are both held', () => {
    const controls = new Controls();
    controls.press('left', 'KeyA');
    controls.press('right', 'KeyD');
    expect(controls.take().moveX).toBe(0);
  });

  it('forgets everything on releaseAll', () => {
    const controls = new Controls();
    controls.press('left', 'KeyA');
    controls.press('attack', 'KeyJ');
    controls.respawn();
    controls.releaseAll();
    expect(controls.take()).toEqual(NO_INPUT);
  });
});
