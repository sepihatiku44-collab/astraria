import { expect, test, type Page } from '@playwright/test';
import { watchForErrors } from './player';

test.setTimeout(90_000);

/** Letters only, and new for every run: the server keeps names while it runs. */
const uniqueName = (start: string) =>
  start + Array.from({ length: 7 }, () => 'abcdefghij'[Math.floor(Math.random() * 10)]).join('');

async function signIn(page: Page, name: string) {
  await page.goto('/#debug');
  await page.getByRole('button', { name: 'Play online' }).click();
  await page.getByLabel('Name for testing').fill(name);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
const pick = (page: Page, group: string, option: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name: option, exact: true })
    .click();
async function create(page: Page, name: string, look: Record<string, string>, calling = '') {
  if (calling) await page.getByRole('radio', { name: calling }).click();
  for (const [group, option] of Object.entries(look)) await pick(page, group, option);
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('radio', { name })).toBeChecked();
  await expect(page.getByRole('radio', { name })).toContainText(calling || 'Squire');
}
async function enter(page: Page) {
  await page.getByRole('button', { name: 'Enter the world' }).click();
  await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
}
const read = (page: Page, what: string) =>
  page.getByTestId('debug').evaluate((box, key) => (box as HTMLElement).dataset[key] ?? '', what);
/** "name x y layers" of everybody else */
const other = async (page: Page, name: string) => {
  const line = (await read(page, 'others')).split(',').find((entry) => entry.startsWith(name));
  return line ? Number(line.split(' ')[1]) : null;
};

test('two players see each other walk, talk, leave and come back', async ({ page, browser }) => {
  const errors = watchForErrors(page);
  const friend = await (await browser.newContext()).newPage();
  const friendErrors = watchForErrors(friend);
  const [aina, bakar] = [uniqueName('Aina'), uniqueName('Bakar')];
  await Promise.all([
    signIn(page, aina).then(() =>
      create(page, aina, { Hair: 'Flowing', 'Hair colour': 'Sky', Skin: 'Umber' }),
    ),
    signIn(friend, bakar).then(() =>
      create(friend, bakar, { Hair: 'Spiky', Eyes: 'Rose' }, 'Apprentice'),
    ),
  ]);
  await Promise.all([enter(page), enter(friend)]);
  await expect.poll(() => other(page, bakar)).not.toBeNull();
  await expect.poll(() => other(friend, aina)).not.toBeNull();
  await expect.poll(() => read(page, 'layers')).toContain('hair-flowing');
  await expect.poll(() => read(friend, 'layers')).toContain('spark-rod');

  const before = Number(await other(friend, aina));
  await page.keyboard.down('KeyD');
  await expect.poll(() => other(friend, aina)).toBeGreaterThan(before + 50);
  await page.keyboard.up('KeyD');

  // Letters in a sentence are not keys of the game
  const place = async () => `${await read(page, 'x')} ${await read(page, 'state')}`;
  await expect.poll(place).toContain('idle');
  const stood = await place();
  await page.keyboard.press('Enter');
  await page.getByLabel('Say something').pressSequentially('was dad here?');
  await page.keyboard.press('Enter');
  await expect(friend.getByRole('log')).toContainText(`${aina} was dad here?`);
  await expect(page.getByLabel('Say something')).toBeHidden();
  expect(await place()).toBe(stood);

  // The menu does not stop a world with others in it
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to your heroes' }).click();
  await expect(page.getByRole('button', { name: 'Enter the world' })).toBeEnabled();
  await expect.poll(() => other(friend, aina)).toBeNull();
  await enter(page);
  await expect.poll(async () => `${await read(page, 'x')} idle`).toBe(stood);

  expect(errors).toEqual([]);
  expect(friendErrors).toEqual([]);
});

test('names are checked, and a hero can be deleted', async ({ page }) => {
  const name = uniqueName('Citra');
  await signIn(page, name);
  await page.getByLabel('Name', { exact: true }).fill('Al');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Use at least 3 letters.')).toBeVisible();
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await create(page, name, {});
  await page.getByRole('button', { name: 'New hero' }).click();
  await page.getByLabel('Name', { exact: true }).fill(name.toUpperCase());
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Somebody already has this name.')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'New hero' })).toBeVisible();
});

test('a second window takes over, and a lost connection comes back', async ({ page, browser }) => {
  const name = uniqueName('Dan');
  await signIn(page, name);
  await create(page, name, {});
  await enter(page);
  const second = await (await browser.newContext()).newPage();
  // Stands between the page and the server, and can cut the line
  const lines: { cut(): void }[] = [];
  await second.routeWebSocket(/:2568/, (page) => {
    const server = page.connectToServer();
    lines.push({
      cut: () => {
        void server.close();
        void page.close({ code: 4010 });
      },
    });
  });
  await signIn(second, name);
  await enter(second);
  await expect(page.getByText('Your account is playing in another window.')).toBeVisible();

  const lost = second.getByText('The connection is gone.');
  const start = Number(await read(second, 'x'));
  lines[0]?.cut();
  await expect(lost).toBeVisible();
  await expect(lost).toBeHidden();
  expect(lines.length).toBeGreaterThan(1);
  await second.keyboard.down('KeyA');
  await expect.poll(async () => Number(await read(second, 'x'))).toBeLessThan(start - 40);
  await second.keyboard.up('KeyA');
});

test('playing alone still works, without the server', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Practice alone' }).click();
  await page.getByRole('button', { name: 'Start as Squire' }).click();
  await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chat' })).toHaveCount(0);
});
