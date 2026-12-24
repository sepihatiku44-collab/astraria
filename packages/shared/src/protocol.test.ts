import { describe, expect, it } from 'vitest';
import { parseClientMessage } from './protocol';

describe('parseClientMessage', () => {
  it.each([
    { type: 'input.move', seq: 1, x: -0.7, y: 0.7 },
    { type: 'input.attack', seq: 3 },
    { type: 'input.skill', seq: 4, slot: 5 },
    { type: 'interaction.request', seq: 6, targetId: 'harbor-guide' },
    { type: 'input.dash', seq: 7 },
  ])('accepts $type', (message) => {
    expect(parseClientMessage(message)).toEqual(message);
  });

  it.each([
    ['a trusted position', { type: 'input.move', seq: 1, x: 1, y: 0, positionX: 9000 }],
    ['client damage', { type: 'input.attack', seq: 1, damage: 999999 }],
    ['a client reward', { type: 'loot.granted', seq: 1, itemId: 'sword' }],
    ['a speed hack', { type: 'input.move', seq: 1, x: 50, y: 0 }],
    ['a skill slot that does not exist', { type: 'input.skill', seq: 1, slot: 9 }],
    ['NaN', { type: 'input.move', seq: Number.NaN, x: 1, y: 0 }],
    ['a negative sequence', { type: 'input.attack', seq: -1 }],
    ['a script as an ID', { type: 'interaction.request', seq: 1, targetId: '<script>' }],
    ['text', 'input.attack'],
    ['nothing', null],
  ])('rejects %s', (_name, message) => {
    expect(parseClientMessage(message)).toBeNull();
  });
});
