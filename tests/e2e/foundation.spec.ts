import { expect, test, type Page } from '@playwright/test';

/** Fails the test on any page error or failed download. */
function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) => errors.push(`${request.url()} failed`));
  return errors;
}

const cameraX = async (page: Page) =>
  Number(/Camera (\d+)/.exec(await page.getByRole('status').innerText())?.[1]);

async function openScene(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open test scene' }).click();
  await expect(page.getByRole('status')).toBeVisible();
}

test('title opens, the scene fills the screen and nothing scrolls', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Astraria' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open test scene' })).toBeEnabled();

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

  // Everything on the title must be inside the screen
  for (const item of await page.locator('.title > *').all()) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});

test('the camera moves both ways and stops after release', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  await openScene(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const session = await page.context().newCDPSession(page);

  const hold = async (side: 'left' | 'right', until: () => Promise<void>) => {
    if (hasTouch) {
      const x = side === 'right' ? width * 0.8 : width * 0.2;
      const touchPoints = [{ x, y: height / 2 }];
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
      await until();
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      const key = side === 'right' ? 'd' : 'ArrowLeft';
      await page.keyboard.down(key);
      await until();
      await page.keyboard.up(key);
    }
  };

  const start = await cameraX(page);
  await hold('right', () => expect.poll(() => cameraX(page)).toBeGreaterThan(start + 150));
  await page.waitForTimeout(1200); // slows down, then the display updates
  const stopped = await cameraX(page);
  await page.waitForTimeout(700);
  expect(await cameraX(page)).toBe(stopped);
  await hold('left', () => expect.poll(() => cameraX(page)).toBeLessThan(stopped - 100));
  expect(errors).toEqual([]);
});

test('portrait asks the player to turn the phone, landscape continues', async ({ page }) => {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await openScene(page);
  const notice = page.getByRole('heading', { name: 'Turn your phone sideways' });
  await expect(notice).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(notice).toBeVisible();

  await page.setViewportSize({ width, height });
  await expect(notice).toBeHidden();
  await expect
    .poll(async () => (await page.locator('canvas').boundingBox())?.width)
    .toBeGreaterThanOrEqual(width - 0.1);
  await expect(page.getByRole('status')).toBeVisible(); // still in the scene, not back at the title
});

test('opened in portrait, the game starts after turning the phone', async ({ page }) => {
  const errors = watchForErrors(page);
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Turn your phone sideways' })).toBeVisible();
  await expect(page.locator('.game')).toHaveAttribute('data-state', 'ready');

  await page.setViewportSize({ width, height });
  await page.getByRole('button', { name: 'Open test scene' }).click();
  await expect
    .poll(async () => (await page.locator('canvas').boundingBox())?.width)
    .toBeGreaterThanOrEqual(width - 0.1);
  const start = await cameraX(page);
  await page.keyboard.down('d'); // proves that the paused game runs again
  await expect.poll(() => cameraX(page)).toBeGreaterThan(start + 50);
  await page.keyboard.up('d');
  expect(errors).toEqual([]);
});

test('shows a clear message when the pictures cannot load', async ({ page }) => {
  await page.route('**/foundation-*.png', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('could not load');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
