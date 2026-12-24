import { expect, test } from '@playwright/test';
import { TestPlayer, watchForErrors } from './player';

test('the title fits, the game fills the screen and nothing scrolls', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Astraria' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Practice' })).toBeEnabled();

  const screen = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  const canvas = await page.locator('canvas').boundingBox();
  expect(canvas?.x).toBe(0);
  expect(canvas?.y).toBe(0);
  expect(canvas?.width).toBeGreaterThanOrEqual(screen.width - 0.1);
  expect(canvas?.height).toBeGreaterThanOrEqual(screen.height - 0.1);
  const overflow = await page.evaluate(() => {
    const { scrollWidth, scrollHeight } = document.documentElement;
    return [scrollWidth - innerWidth, scrollHeight - innerHeight];
  });
  expect(overflow).toEqual([0, 0]);
  for (const item of await page.locator('.title > *').all()) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});

test('the HUD and the pause menu fit and do not cover each other', async ({ page, hasTouch }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Practice' }).click();
  const parts = ['.vitals', '.place', ...(hasTouch ? ['.buttons', '.stick'] : ['.slots'])];
  const boxes: { x: number; y: number; width: number; height: number }[] = [];
  for (const part of parts) {
    await expect(page.locator(part)).toBeInViewport({ ratio: 1 });
    const box = await page.locator(part).boundingBox();
    if (box) boxes.push(box);
  }
  expect(boxes).toHaveLength(parts.length);
  boxes.forEach((a, index) => {
    for (const b of boxes.slice(index + 1)) {
      const apart =
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y;
      expect(apart).toBe(true);
    }
  });
  // Large enough for a thumb
  for (const button of await page.locator('.hud button').all()) {
    const box = await button.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(48);
  }
  await page.getByRole('button', { name: 'Pause' }).click();
  for (const part of ['.menu', '.keys']) {
    await expect(page.locator(part)).toBeInViewport({ ratio: 1 });
  }
});

test('portrait asks the player to turn the phone, landscape continues', async ({
  page,
  hasTouch,
}) => {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const player = await TestPlayer.start(page, hasTouch);
  const notice = page.getByRole('heading', { name: 'Turn your phone sideways' });
  await expect(notice).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(notice).toBeVisible();
  await page.setViewportSize({ width, height });
  await expect(notice).toBeHidden();
  await expect
    .poll(async () => (await page.locator('canvas').boundingBox())?.width)
    .toBeGreaterThanOrEqual(width - 0.1);
  await player.runTo(260); // still in the same run, and it moves
});

test('opened in portrait, the game starts after turning the phone', async ({ page }) => {
  const errors = watchForErrors(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Turn your phone sideways' })).toBeVisible();
  await expect(page.locator('.game')).toHaveAttribute('data-state', 'ready');
  await page.setViewportSize({ width, height });
  await page.getByRole('button', { name: 'Practice' }).click();
  await expect
    .poll(async () => (await page.locator('canvas').boundingBox())?.width)
    .toBeGreaterThanOrEqual(width - 0.1);
  await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('shows a clear message when the pictures cannot load', async ({ page }) => {
  await page.route('**/sunleaf-meadow-*.png', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not load');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('characters can be made inside a frame that may not send forms or keep anything', async ({
  page,
}) => {
  await page.route('**/frame', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<iframe sandbox="allow-scripts" src="/" style="position:fixed;inset:0;border:0;width:100%;height:100%"></iframe>`,
    }),
  );
  // A frame like this has no origin, so the server must let everyone load the files
  await page.route('**/assets/**', async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers(), 'access-control-allow-origin': '*' };
    await route.fulfill({ response, headers });
  });
  await page.goto('/frame');
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: 'Play' }).click();
  await frame.getByLabel('Name').fill('Lyra');
  await frame.getByRole('button', { name: 'Create' }).click();
  await expect(frame.getByText('This browser does not allow saving.')).toBeVisible();
  await frame.getByRole('button', { name: 'Enter the world' }).click();
  await expect(frame.getByRole('meter', { name: 'XP' })).toBeVisible();
});
