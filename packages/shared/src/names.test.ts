import { expect, it } from 'vitest';
import { characterNameSchema } from './character';
import { coverWords, isNameAllowed } from './names';

const blocked = { anywhere: ['darn'], alone: ['mod'] };

it('finds blocked names in disguise, and leaves the others', () => {
  for (const name of ['Darn', 'xXd4rnXx', 'DAAARRN', 'Mod', 'M0d'])
    expect(isNameAllowed(name, blocked), name).toBe(false);
  for (const name of ['Modesta', 'Aina', 'Dan']) expect(isNameAllowed(name, blocked)).toBe(true);
});

it('covers only the rude words of a sentence', () =>
  expect(coverWords('Oh d4rn, a modern boar!', blocked)).toBe('Oh ****, a modern boar!'));

it('names are short and plain', () => {
  for (const name of ['Al', 'A name', '7up', 'x'.repeat(17), 'Zoë', '<b>', ''])
    expect(characterNameSchema.safeParse(name).success, name).toBe(false);
  expect(characterNameSchema.safeParse('Aina7').success).toBe(true);
});
