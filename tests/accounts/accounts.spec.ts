import { expect, test, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { TestPlayer, watchForErrors } from '../e2e/player';

// GAME_DESIGN.md section 19, Phase 3: "authenticated character persists across browser sessions;
// unauthorized account cannot access another character".

const password = 'moss-and-thorn-7';
const newEmail = () => `${randomUUID()}@example.com`;
const newName = () =>
  `T${randomUUID()
    .replace(/[^a-z]/g, '')
    .padEnd(9, 'x')
    .slice(0, 9)}`;

async function openSignIn(page: Page) {
  await page.goto('/#debug');
  await page.reload(); // the address may be the same as before
  await page.getByRole('button', { name: 'Play', exact: true }).click();
}
async function signUp(page: Page, email: string) {
  await openSignIn(page);
  await page.getByRole('button', { name: 'I am new here' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
}
async function signIn(page: Page, email: string, word = password) {
  await openSignIn(page);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(word);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
async function create(page: Page, name: string) {
  await page.getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('radio', { name: `${name}, level 1` })).toBeChecked();
}

test('a character is there again in another browser, and nobody else sees it', async ({
  page,
  hasTouch,
  browser,
}) => {
  test.setTimeout(60_000);
  const errors = watchForErrors(page);
  const [email, name] = [newEmail(), newName()];
  await signUp(page, email);
  await create(page, name);
  const player = await TestPlayer.enter(page, hasTouch, false);
  await player.runTo(240);
  await player.interact();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await expect(page.getByText('Defeat Mosslings 0 / 5')).toBeVisible();

  const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
  const elsewhere = await context.newPage();
  await signIn(elsewhere, email);
  await expect(elsewhere.getByRole('radio', { name: `${name}, level 1` })).toBeVisible();
  await expect(elsewhere.getByText('Defeat Mosslings 0 / 5')).toBeVisible();
  await elsewhere.getByRole('button', { name: 'Sign out' }).click();
  await expect(elsewhere.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  // A second account in the same browser sees nothing of the first, and cannot take its name
  await signUp(elsewhere, newEmail());
  await expect(elsewhere.getByRole('heading', { name: 'New character' })).toBeVisible();
  await elsewhere.getByLabel('Name').fill(name.toUpperCase());
  await elsewhere.getByRole('button', { name: 'Create' }).click();
  await expect(elsewhere.getByText('Someone already has this name.')).toBeVisible();
  await context.close();
  expect(errors).toEqual([]);
});

test('a reload keeps the player signed in, and a page that closes saves', async ({
  page,
  hasTouch,
}) => {
  const name = newName();
  await signUp(page, newEmail());
  await create(page, name);
  const player = await TestPlayer.enter(page, hasTouch, false);
  await player.runTo(240);
  await player.interact();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.reload(); // long before the next regular save
  await page.getByRole('button', { name: 'Play' }).click();
  await page.getByRole('radio', { name: `${name}, level 1` }).click();
  await expect(page.getByText('Defeat Mosslings 0 / 5')).toBeVisible();
});

test('plays on without a connection and saves when it is back', async ({ page, hasTouch }) => {
  test.setTimeout(60_000);
  await signUp(page, newEmail());
  await create(page, newName());
  const player = await TestPlayer.enter(page, hasTouch, false);
  await page.route('**/functions/v1/game', (route) => route.abort());
  await player.runTo(240);
  await player.interact();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('No connection.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('region', { name: 'Quest', exact: true })).toContainText('0 / 5');
  await page.unroute('**/functions/v1/game');
  await expect(page.getByText('No connection.')).toBeHidden({ timeout: 30_000 });
  await page.reload();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByText('Defeat Mosslings 0 / 5')).toBeVisible();
});

test('wrong passwords are refused, and the device can be used instead', async ({ page }) => {
  await signIn(page, newEmail(), 'something-else');
  await expect(page.getByText('The email or the password is wrong.')).toBeVisible();
  await expect(page.locator('.sign-in')).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Play on this device without an account' }).click();
  await expect(page.getByRole('heading', { name: 'New character' })).toBeVisible();
});
