const NAMES: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'R Shift',
  Minus: '-',
  Equal: '=',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backquote: '`',
  Backslash: '\\',
};

/** What to print on a key: "KeyA" is A. Named after an English keyboard. */
export function keyName(code: string | undefined): string {
  if (!code) return '';
  return NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}

/** Keys that the browser or the game needs for itself. */
export function canUseKey(code: string): boolean {
  return (
    code !== '' && !/^(Escape|Tab|Enter|F\d+|Meta|Control|Alt|ContextMenu|CapsLock)/.test(code)
  );
}
