const LOOKALIKES: Record<string, string> = {
  ...{ '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g' },
};

/** Plain letters only, so "B4d" and "baaad" are both "bad". */
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/\d/g, (digit) => LOOKALIKES[digit] ?? '')
    .replace(/(.)\1+/g, '$1');

/** anywhere = also inside of a longer name. alone = only as the whole name. */
export interface BlockedNames {
  anywhere: readonly string[];
  alone: readonly string[];
}

export function isNameAllowed(name: string, { anywhere, alone }: BlockedNames): boolean {
  const text = plain(name);
  return (
    !anywhere.some((word) => text.includes(plain(word))) && !alone.some((w) => text === plain(w))
  );
}

/** Covers rude words. Everything else stays as it was typed. */
export const coverWords = (text: string, blocked: BlockedNames) =>
  text.replace(/[\p{L}\p{N}]+/gu, (word) =>
    isNameAllowed(word, blocked) ? word : '*'.repeat(word.length),
  );
