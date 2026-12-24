import { expect, test, type Page } from '@playwright/test';
import { TestPlayer, watchForErrors } from './player';

// GAME_DESIGN.md section 19, Phase 3, in a browser and without an account. The same with an
// account is in tests/accounts.

const look = { hair: 'original', skin: 'original', eyes: 'original', outfit: 'original' };

/** A character that already stands at one step of the first quest. */
function characterAt(step: number, more: { count?: number; objects?: string[] } = {}) {
  return {
    id: '0b54dc8a-5f0c-4c3c-9d4b-6d1f3f0c1a01',
    name: 'Lyra',
    classId: 'warrior',
    appearance: look,
    level: 1,
    xp: 0,
    mapId: 'sunleaf-meadow',
    spawnId: 'start',
    items: [{ itemId: 'sunpetal-potion', quantity: 5, slot: 0 }],
    quests: [
      { questId: 'road-to-asterhaven', status: 'active', step, count: 0, objects: [], ...more },
    ],
    unlockedSkillIds: [],
    credit: { atMs: 0, groups: {} },
    version: 1,
  };
}
async function enter(page: Page, touch: boolean, character: object) {
  await page.goto('/');
  await page.evaluate(
    (entry) => localStorage.setItem('astraria:characters', JSON.stringify([entry])),
    character,
  );
  return TestPlayer.enter(page, touch);
}
const tracker = (page: Page) => page.getByRole('region', { name: 'Quest', exact: true });

test('makes a character, talks to Mira, and finds both again after a reload', async ({
  page,
  hasTouch,
}) => {
  const errors = watchForErrors(page);
  await page.goto('/#debug');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.getByRole('radio', { name: 'Ranger' }).click();
  await page.getByRole('radio', { name: 'Ember' }).click();
  await page.getByLabel('Name').fill('L');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Use at least 3 letters')).toBeVisible();
  // Typed like a person: these letters are also keys of the game
  await page.getByLabel('Name').fill('');
  await page.getByLabel('Name').pressSequentially('Jadeqi');
  await expect(page.getByLabel('Name')).toHaveValue('Jadeqi');
  await page.keyboard.press('Enter');
  const player = await TestPlayer.enter(page, hasTouch, false);

  await player.runTo(240);
  await player.interact();
  const talk = page.getByRole('dialog', { name: 'Warden Mira' });
  await expect(talk).toContainText('Halt!');
  await talk.getByRole('button', { name: 'Next' }).click();
  await talk.getByRole('button', { name: 'Next' }).click();
  await talk.getByRole('button', { name: 'Goodbye' }).click();
  await expect(talk).toBeHidden();
  await expect(tracker(page)).toContainText('Defeat Mosslings 0 / 5');

  await page.reload();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByRole('radio', { name: 'Jadeqi, level 1' })).toBeChecked();
  await expect(page.getByText('Defeat Mosslings 0 / 5')).toBeVisible();

  // The name is taken, also in other letters
  await page.getByRole('button', { name: 'New character' }).click();
  await page.getByLabel('Name').fill('JADEQI');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByText('Someone already has this name.')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Keep' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'New character' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a Mossling gives XP and counts for the quest', async ({ page, hasTouch }) => {
  const player = await enter(page, hasTouch, characterAt(1, { count: 3 }));
  await expect(tracker(page)).toContainText('3 / 5');
  await player.runTo(560);
  await expect(async () => {
    await player.tap('attack');
    await expect(tracker(page)).toContainText('4 / 5', { timeout: 10 });
  }).toPass({ intervals: [130], timeout: 20_000 });
  expect(await player.meter('XP')).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Pause' }).dispatchEvent('click');
  await expect(page.getByText('Everything is saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Save and leave' }).click();
  await expect(page.getByText('Defeat Mosslings 4 / 5')).toBeVisible();
});

test('the last crate opens the next goal', async ({ page, hasTouch }) => {
  const objects = ['supplies-2', 'supplies-3'];
  const player = await enter(page, hasTouch, characterAt(2, { count: 2, objects }));
  await player.runTo(490);
  await page.waitForTimeout(400);
  await expect(async () => {
    await player.tap('jump', 280);
    await player.tap('jump', 400);
    await expect.poll(async () => (await player.status()).y, { timeout: 1200 }).toBe(336);
  }).toPass({ timeout: 15_000 });
  await player.interact();
  await expect(tracker(page)).toContainText('Wake the meadow waystone');
});

test('the end of the quest unlocks the ultimate', async ({ page, hasTouch }) => {
  const player = await enter(page, hasTouch, characterAt(5));
  await player.tap('ultimate');
  await expect(page.getByRole('status')).toContainText('Mira');
  await player.runTo(240);
  await player.interact();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(tracker(page)).toBeHidden();
  await expect(page.getByRole('region', { name: 'Lyra' })).toContainText('2');
  await page.waitForTimeout(300);
  await player.tap('ultimate');
  await expect.poll(async () => (await player.effects()).sprites).toBeGreaterThan(0);
  await expect.poll(() => player.meter('MP')).toBeLessThan(60);

  await page.getByRole('button', { name: 'Quests' }).dispatchEvent('click');
  await expect(page.getByRole('dialog', { name: 'Quests' })).toContainText('Complete');
});

test('a potion heals, and the bag counts it', async ({ page, hasTouch }) => {
  const player = await enter(page, hasTouch, characterAt(1));
  await player.drinkHp();
  await expect(page.getByRole('status')).toHaveText('HP is full');
  await player.runTo(640);
  const full = 120;
  await expect.poll(() => player.meter('HP'), { timeout: 20_000 }).toBeLessThan(full);
  await player.runTo(380); // the Mosslings do not come here
  const hurt = await player.meter('HP');
  await player.drinkHp();
  await expect.poll(() => player.meter('HP')).toBeGreaterThan(hurt);
  await page.getByRole('button', { name: 'Bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Bag' });
  await expect(bag.getByRole('button', { name: 'Sunpetal Potion, 4' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bag).toBeHidden();
});

test('everything fits on the screen', async ({ page, hasTouch }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();
  for (const name of ['Create', 'Back']) {
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await expect(page.locator('.colours').last()).toBeInViewport({ ratio: 1 });

  const player = await enter(page, hasTouch, characterAt(1, { count: 3 }));
  await player.runTo(240);
  if (!hasTouch) await page.setViewportSize({ width: 1000, height: 560 }); // a small window
  const parts = ['.vitals', '.tracker', '.place'];
  if (hasTouch) parts.push('.stick', ...['skill-1', 'item-1', 'interact'].map((n) => `.${n}`));
  else parts.push('.slots', '.help', '.prompt');
  const boxes: { part: string; x: number; y: number; width: number; height: number }[] = [];
  for (const part of parts) {
    await expect(page.locator(part)).toBeInViewport({ ratio: 1 });
    const box = await page.locator(part).boundingBox();
    if (box) boxes.push({ part, ...box });
  }
  expect(boxes).toHaveLength(parts.length);
  boxes.forEach((a, index) => {
    for (const b of boxes.slice(index + 1)) {
      const apart =
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y;
      expect(apart, `${a.part} covers ${b.part}`).toBe(true);
    }
  });
  for (const button of await page.locator('.hud button').all()) {
    const box = await button.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(48);
  }
  for (const [button, sheet] of [
    ['Bag', '.bag'],
    ['Quests', '.journal'],
  ] as const) {
    await page.getByRole('button', { name: button }).click();
    await expect(page.locator(sheet)).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Close' }).click();
  }
});
