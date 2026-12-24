import { describe, expect, it } from 'vitest';
import { parseClientMessage } from './protocol';

describe('parseClientMessage', () => {
  it.each([
    { type: 'input.move', seq: 1, x: -1, y: 0 },
    { type: 'input.jump', seq: 2, pressed: true },
    { type: 'input.attack', seq: 3 },
    { type: 'input.skill', seq: 4, slot: 6 },
    { type: 'input.dodge', seq: 5, direction: 1 },
    { type: 'interaction.request', seq: 6, targetId: 'meadow-portal' },
  ])('accepts $type', (message) => {
    expect(parseClientMessage(message)).toEqual(message);
  });

  it.each([
    ['a trusted position', { type: 'input.move', seq: 1, x: 1, y: 0, positionX: 9000 }],
    ['client damage', { type: 'input.attack', seq: 1, damage: 999999 }],
    ['a client reward', { type: 'loot.granted', seq: 1, itemId: 'sword' }],
    ['a speed hack', { type: 'input.move', seq: 1, x: 50, y: 0 }],
    ['a skill slot that does not exist', { type: 'input.skill', seq: 1, slot: 7 }],
    ['NaN', { type: 'input.move', seq: Number.NaN, x: 1, y: 0 }],
    ['a negative sequence', { type: 'input.attack', seq: -1 }],
    ['a script as an ID', { type: 'interaction.request', seq: 1, targetId: '<script>' }],
    ['text', 'input.attack'],
    ['nothing', null],
  ])('rejects %s', (_name, message) => {
    expect(parseClientMessage(message)).toBeNull();
  });
});
