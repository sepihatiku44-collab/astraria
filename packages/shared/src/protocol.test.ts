import { describe, expect, it } from 'vitest';
import { MAX_STEPS_PER_MESSAGE, parseClientMessage } from './protocol';

describe('client messages', () => {
  const step = [0.5, -1, 1, 2, 120, -40];

  it('accepts intents', () => {
    const input = { seq: 7, steps: [step, [0, 0, 0, 0, 0, 0]], use: 'clover-tea', respawn: true };
    expect(parseClientMessage('input', input)).toEqual(input);
    expect(parseClientMessage('chat', { text: '  hello ' })).toEqual({ text: 'hello' });
    expect(parseClientMessage('take-off', { slot: 'head' })).toEqual({ slot: 'head' });
  });

  it.each([
    ['a position', 'input', { seq: 1, steps: [step], x: 500 }],
    ['a stick beyond its edge', 'input', { seq: 1, steps: [[1.5, 0, 0, 0, 0, 0]] }],
    ['a number that is none', 'input', { seq: 1, steps: [[NaN, 0, 0, 0, 0, 0]] }],
    ['a skill that nobody has', 'input', { seq: 1, steps: [[0, 0, 0, 9, 0, 0]] }],
    ['an aim beyond the screen', 'input', { seq: 1, steps: [[0, 0, 1, 0, 9000, 0]] }],
    ['a step without an aim', 'input', { seq: 1, steps: [[0, 0, 0, 0]] }],
    ['no steps', 'input', { seq: 1, steps: [] }],
    ['too many', 'input', { seq: 1, steps: Array(MAX_STEPS_PER_MESSAGE + 1).fill(step) }],
    ['a reward', 'quest', { action: 'complete', questId: 'a', coins: 999 }],
    ['empty words', 'chat', { text: '   ' }],
    ['a speech', 'chat', { text: 'a'.repeat(500) }],
    ['nothing', 'wear', null],
  ] as const)('refuses %s', (_name, type, message) => {
    expect(parseClientMessage(type, message)).toBeNull();
  });
});
