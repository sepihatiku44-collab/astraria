import { expect, test } from '@playwright/test';
import { TestPlayer, watchForErrors } from './player';

test('sound starts with the first tap, and the music follows the game', async ({
  page,
  hasTouch,
}) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  await expect.poll(() => player.sound()).toContain('running');
  await expect.poll(() => player.sound()).toContain('sunleaf-meadow-theme');
  expect(errors).toEqual([]);
});

test('settings fit on the screen and are kept for the next visit', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  for (const tab of await page.getByRole('tab').all()) {
    await tab.click();
    await expect(page.locator('.settings')).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('tab', { name: 'Sound' }).click();
  await page.getByRole('slider', { name: 'Music' }).fill('25');
  await page.getByRole('tab', { name: 'Picture' }).click();
  await page.getByRole('button', { name: 'Low' }).click();
  await page.getByRole('switch', { name: 'Screen shake' }).click();

  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Sound' }).click();
  await expect(page.getByRole('slider', { name: 'Music' })).toHaveValue('25');
  await page.getByRole('tab', { name: 'Picture' }).click();
  await expect(page.getByRole('button', { name: 'Low' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('switch', { name: 'Screen shake' })).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('a key can be changed', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'only for keyboards');
  await page.goto('/#debug');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Controls' }).click();
  await page.getByRole('button', { name: 'Ultimate: 2. Change' }).click();
  await page.keyboard.press('r');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect(page.locator('.slot kbd').last()).toHaveText('R');
  await page.keyboard.press('r');
  await expect(page.locator('.ultimate')).toBeVisible();
});

test('the size of the buttons can be changed', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'only for touch screens');
  await TestPlayer.start(page, hasTouch);
  const width = async () => (await page.locator('.act.attack').boundingBox())?.width ?? 0;
  const before = await width();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Controls' }).click();
  await page.getByRole('slider').fill('130');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect.poll(width).toBeGreaterThan(before * 1.2);
});

test('low effects show less, but hit exactly as hard', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  await page.addInitScript(() => {
    localStorage.setItem('astraria-settings', JSON.stringify({ effects: 'low' }));
  });
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(620);
  await player.tap('ultimate');
  let most = 0;
  await expect
    .poll(
      async () => {
        most = Math.max(most, (await player.effects()).motes);
        return player.defeated();
      },
      { intervals: [60] },
    )
    .toBeGreaterThan(0);
  expect(most).toBeLessThanOrEqual(40);
  expect(errors).toEqual([]);
});
