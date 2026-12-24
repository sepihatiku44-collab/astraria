import { expect, test } from '@playwright/test';
import { TestPlayer, watchForErrors } from './player';

const HEROES = [
  { name: 'Vanguard', id: 'warrior', hp: 120, ultimate: 'Stormfall Verdict' },
  { name: 'Arcanist', id: 'mage', hp: 84, ultimate: 'Starfall Cataclysm' },
  { name: 'Blade Dancer', id: 'assassin', hp: 94, ultimate: 'Thousand Petal Waltz' },
  { name: 'Ranger', id: 'archer', hp: 90, ultimate: 'Spirit Falcon' },
  { name: 'Bloom Priest', id: 'priest', hp: 104, ultimate: 'Lotus Sanctuary' },
];

for (const { name, id, hp, ultimate } of HEROES) {
  test(`${name}: the ultimate defeats Mosslings and leaves nothing behind`, async ({
    page,
    hasTouch,
  }) => {
    const errors = watchForErrors(page);
    const player = await TestPlayer.start(page, hasTouch, name);
    await expect(page.getByRole('meter', { name: 'HP' })).toHaveAttribute(
      'aria-valuemax',
      String(hp),
    );
    // Another attempt walks to the next group when nobody was near enough
    await expect(async () => {
      await player.runTo((await player.status()).x < 500 ? 620 : 700);
      await expect.poll(() => player.meter('MP'), { timeout: 12_000 }).toBeGreaterThan(55);
      await player.tap('ultimate');
      await expect(page.locator('.ultimate')).toContainText(ultimate);
      await expect.poll(async () => (await player.effects()).sprites).toBeGreaterThan(3);
      await expect.poll(() => player.defeated(), { timeout: 5000 }).toBeGreaterThan(0);
    }).toPass({ timeout: 25_000 });
    await expect(page.locator('.ultimate')).toBeHidden();
    // Everything is cleaned up after a while
    await expect
      .poll(() => player.effects(), { timeout: 8000 })
      .toEqual({ sprites: 0, motes: 0, textures: [`vfx-${id}`] });
    expect(errors).toEqual([]);
  });
}

test('changing the hero between two runs changes everything', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch, 'Arcanist');
  await player.tap('ultimate');
  await expect(page.locator('.ultimate')).toContainText('Starfall Cataclysm');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Leave to title' }).click();
  await page.getByRole('radio', { name: 'Ranger' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect.poll(async () => (await player.effects()).textures).toEqual(['vfx-archer']);
  await player.tap('ultimate');
  await expect(page.locator('.ultimate')).toContainText('Spirit Falcon');
  await expect.poll(async () => (await player.effects()).sprites).toBeGreaterThan(3);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test('the chosen hero is kept for the next visit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Ranger' }).click();
  await expect(page.locator('.hero-note')).toContainText('Ranger');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Ranger' })).toBeChecked();
});

test('says so when the effects of a hero cannot load', async ({ page }) => {
  await page.route('**/vfx-mage-*.png', (route) => route.abort());
  await page.goto('/');
  await page.getByRole('radio', { name: 'Arcanist' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect(page.getByRole('alert')).toContainText('could not load');
});
