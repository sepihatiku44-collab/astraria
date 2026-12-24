import { expect, it } from 'vitest';
import { takeFree } from './pool';

const make = () => ({ sprite: { visible: true } });

it('uses hidden entries again, and never shows more than the limit', () => {
  const pool: ReturnType<typeof make>[] = [];
  const [first, second] = [takeFree(pool, 2, make), takeFree(pool, 2, make)];
  expect(takeFree(pool, 2, make)).toBeNull();
  if (first) first.sprite.visible = false;
  expect(takeFree(pool, 2, make)).toBe(first);
  expect(pool).toEqual([first, second]);
});

it('keeps to a lower limit after the setting was changed', () => {
  const pool = [make(), make(), make()];
  for (const { sprite } of pool.slice(1)) sprite.visible = false;
  expect(takeFree(pool, 1, make)).toBeNull();
});
