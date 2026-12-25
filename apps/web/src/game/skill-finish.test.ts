import { startContent } from '@aetheria/content';
import { expect, it } from 'vitest';
import { FINISHES } from './skill-finish';

const skills = startContent.heroes.flatMap(({ basicAttack, skills: five }) => [
  basicAttack,
  ...five,
]);

it('every skill that hurts has a blow and smoke, and nothing that heals or protects does', () => {
  const hurts = skills.filter(({ coefficient }) => coefficient > 0).map(({ id }) => id);
  expect(Object.keys(FINISHES).sort()).toEqual(hurts.sort());
});
