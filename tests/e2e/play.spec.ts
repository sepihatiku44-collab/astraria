import { expect, test } from '@playwright/test';
import { TestPlayer, watchForErrors } from './player';

// GAME_DESIGN.md section 19, Phase 1: "user can move, jump across platforms, defeat an enemy,
// take damage and respawn". Every test plays with real keys or real touches.

test('moves both ways and stops after release', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(300);
  await page.waitForTimeout(600);
  const stopped = (await player.status()).x;
  await page.waitForTimeout(500);
  expect((await player.status()).x).toBe(stopped);
  await player.runTo(200);
  expect(errors).toEqual([]);
});

test('jumps onto a platform and drops back down', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(376); // under the first platform
  await page.waitForTimeout(400);
  await player.tap('jump', 350);
  await expect.poll(async () => (await player.status()).y).toBe(384);
  await player.press('down');
  await player.tap('jump');
  await player.release('down');
  await expect.poll(async () => (await player.status()).y).toBe(448);
});

test('reaches a high platform with a second jump in the air', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(490); // under a platform that is 112 pixels up. One jump reaches 70
  await page.waitForTimeout(400);
  await player.tap('jump', 500);
  await expect.poll(async () => (await player.status()).y).toBe(448);
  await expect(async () => {
    await player.tap('jump', 280);
    await player.tap('jump', 400);
    await expect.poll(async () => (await player.status()).y, { timeout: 1200 }).toBe(336);
  }).toPass({ timeout: 10_000 });
});

test('defeats a Mossling with the combo', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(560);
  await expect(async () => {
    await player.tap('attack');
    expect(await player.defeated()).toBeGreaterThan(0);
  }).toPass({ intervals: [130], timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('Cleave costs MP and says so when it is not ready', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.tap('skill');
  await expect.poll(() => player.meter('MP')).toBeLessThanOrEqual(46);
  await player.tap('skill');
  await expect(page.getByRole('status')).toHaveText('Not ready yet');
});

test('takes damage, is defeated and respawns with full HP', async ({ page, hasTouch }) => {
  test.setTimeout(60_000);
  const player = await TestPlayer.start(page, hasTouch);
  await player.runTo(700);
  // Hits push the player away, so keep walking back between the Mosslings without fighting
  const defeat = page.getByRole('heading', { name: 'You were defeated' });
  let lowest = await player.meter('HP');
  await expect(async () => {
    const direction = (await player.status()).x < 700 ? 'right' : 'left';
    await player.tap(direction, 400);
    const hp = await player.meter('HP');
    expect(hp).toBeLessThanOrEqual(lowest); // nothing heals the player
    lowest = hp;
    await expect(defeat).toBeVisible({ timeout: 100 });
  }).toPass({ intervals: [50], timeout: 45_000 });
  expect(lowest).toBe(0);
  const respawn = page.getByRole('button', { name: 'Respawn' });
  if (hasTouch) await respawn.tap();
  else {
    await expect(respawn).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect.poll(() => player.meter('HP')).toBe(120);
  await expect.poll(async () => (await player.status()).x).toBe(160);
});

test('pause stops the world, and leaving starts again from the beginning', async ({
  page,
  hasTouch,
}) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.press('right');
  await page.waitForTimeout(400);
  if (hasTouch) await page.getByRole('button', { name: 'Pause' }).dispatchEvent('click');
  else await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.waitForTimeout(300); // the debug panel catches up
  const { x } = await player.status();
  await page.waitForTimeout(500);
  expect((await player.status()).x).toBe(x);
  await player.release('right');

  await page.getByRole('button', { name: 'Resume' }).click();
  await page.waitForTimeout(500);
  expect(Math.abs((await player.status()).x - x)).toBeLessThan(12); // does not keep running

  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Leave to title' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect.poll(async () => (await player.status()).x).toBe(160);
});
