import { expect, test } from '@playwright/test';
import {
  GARDEN_TO_PELLA,
  PELLA_TO_GARDEN,
  TestPlayer,
  TO_BOARS,
  TO_GARDEN,
  TO_PELLA,
  watchForErrors,
} from './player';

test.setTimeout(90_000);

test('the title fits on the screen and opens the settings', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle('Aetheria Online');
  await expect(page.getByRole('heading', { name: 'Aetheria Online' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toBeEnabled();
  const size = page.viewportSize() ?? { width: 0, height: 0 };
  for (const item of [...(await page.locator('.title button').all()), page.locator('h1')]) {
    const box = await item.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 9999)).toBeLessThanOrEqual(size.width);
    expect((box?.y ?? 0) + (box?.height ?? 9999)).toBeLessThanOrEqual(size.height);
  }
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('walks in all directions and stops at the sea', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  const start = await player.status();
  for (const [dx, dy, facing] of [
    ...([
      [1, 0, 'e'],
      [-1, 0, 'w'],
      [0, -1, 'n'],
      [0, 1, 's'],
    ] as const),
    ...([
      [1, 1, 'se'],
      [-1, -1, 'nw'],
      [1, -1, 'ne'],
      [-1, 1, 'sw'],
    ] as const),
  ]) {
    await player.lean(dx, dy);
    await expect.poll(async () => (await player.status()).facing).toBe(facing);
  }
  await player.lean(0, 0);
  // Down the dock to its end: water is on three sides
  await player.walk([[start.x, 760]]);
  await player.lean(0, 1);
  await expect
    .poll(async () => (await player.status()).y, { timeout: 15_000 })
    .toBeGreaterThan(960);
  await page.waitForTimeout(1500);
  const end = await player.status();
  await page.waitForTimeout(600);
  expect((await player.status()).y).toBe(end.y);
  expect(end.y).toBeLessThan(1024);
  await player.lean(0, 0);
  await expect.poll(async () => (await player.status()).state).toBe('idle');
  expect(errors).toEqual([]);
});

test('talks with Pella', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.walk(TO_PELLA);
  await player.talk();
  const box = page.getByRole('dialog', { name: 'Pella' });
  await expect(box).toBeVisible();
  // Nobody walks away in the middle of a talk
  const { x } = await player.status();
  if (!hasTouch) await page.keyboard.press('d', { delay: 200 });
  expect((await player.status()).x).toBe(x);
  const first = await box.locator('p').innerText();
  await box.getByRole('button', { name: 'Next' }).click();
  await expect(box.locator('p')).not.toHaveText(first);
  while (await box.getByRole('button', { name: 'Next' }).isVisible()) {
    await box.getByRole('button', { name: 'Next' }).click();
  }
  // At the end she asks for help, and shows what she gives for it
  await expect(box.getByRole('list', { name: 'Reward' })).toContainText('Clover Tea');
  await box.getByRole('button', { name: 'Not now' }).click();
  await expect(box).toBeHidden();
  await expect(page.locator('.quest')).toContainText('Talk to Pella');
});

test('changes gear: every layer goes on and off, and the world waits', async ({
  page,
  hasTouch,
}) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  const layers = async () => (await player.status()).layers;
  await expect.poll(layers).toContain('harbor-blade-front');
  const at = await player.status();
  if (hasTouch) await page.getByRole('button', { name: 'Gear' }).tap();
  else await page.keyboard.press('c');
  const panel = page.getByRole('dialog', { name: 'Gear' });
  await expect(panel).toBeVisible();

  // Another weapon takes the place of the first. A helm presses the hair
  await panel.getByRole('button', { name: /^Tidebreaker/ }).click();
  await panel.getByRole('button', { name: /^Tidewarden Helm/ }).click();
  await expect.poll(layers).toContain('tide-helm-front');
  const armed = (await layers()).split(' ');
  expect(armed).toContain('hair-windblown-pressed');
  expect(armed).not.toContain('harbor-blade-front');
  const order = ['tidebreaker-back', 'body', 'squire-tunic-front', 'face-calm', 'tide-helm-front'];
  expect(armed.filter((layer) => order.includes(layer))).toEqual(order);

  // A costume covers the tunic, and gives it back
  const robe = panel.getByRole('button', { name: /^Lantern Robe/ });
  await robe.click();
  await expect(robe).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(layers).toContain('lantern-robe-front');
  expect(await layers()).not.toContain('squire-tunic');
  await robe.click();
  await expect.poll(layers).toContain('squire-tunic-front');

  await panel.getByRole('button', { name: 'Turn left' }).click();
  await panel.getByRole('button', { name: 'Skill' }).click();
  if (!hasTouch) await page.keyboard.press('d', { delay: 200 });
  await panel.getByRole('button', { name: 'Done' }).click();
  await expect(panel).toBeHidden();
  // Nothing has moved, and the new weapon fights
  expect(await player.status()).toMatchObject({ x: at.x, y: at.y });
  await player.press('attack');
  await expect.poll(async () => (await player.status()).state).toBe('sword-swing');
  await player.release('attack');
  expect(await layers()).toContain('tidebreaker-front');
  expect(errors).toEqual([]);
});

test('defeats Puddle Puffs with the sword and with Crescent Strike', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  await player.walk(TO_GARDEN);
  await player.fight();
  expect(await player.defeated()).toBeGreaterThanOrEqual(1);
  await player.fight(true);
  expect(await player.defeated()).toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('Crescent Strike shows light, cools down, and cleans up', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.press('skill-1');
  await expect.poll(async () => (await player.status()).motes).toBeGreaterThan(10);
  await player.release('skill-1');
  const shade = page.locator(hasTouch ? '.skill-1 .shade' : '.slot:nth-child(2)');
  const left = () => shade.evaluate((e) => parseFloat(e.style.getPropertyValue('--cooldown')));
  expect(await left()).toBeGreaterThan(40);
  await expect.poll(left, { timeout: 15_000 }).toBe(0);
  await expect.poll(async () => (await player.status()).sprites, { timeout: 15_000 }).toBe(0);
});

test('plays both quests, from the first puff to the Clover Charm', async ({ page, hasTouch }) => {
  test.setTimeout(400_000);
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  const tracker = page.locator('.quest');
  const map = async () => (await player.status()).map;
  await player.walk(TO_PELLA);
  await player.talk();
  await player.read('Accept');
  await expect(tracker).toContainText('A Field in Trouble');

  // The gate is closed before the quest is done
  await player.walk(PELLA_TO_GARDEN.slice(0, 3));
  await player.walk([[1300, 455]]);
  await player.lean(1, 0);
  await expect(page.locator('.toasts')).toContainText('The gate is closed', { timeout: 15_000 });
  await player.lean(0, 0);
  expect(await map()).toBe('sunhaven-port');

  await player.walk([[1136, 345]]);
  for (let i = 0; i < 3; i++) await player.fight(true);
  await expect(tracker).toContainText('Go back to Pella');
  // What they left goes into the bag by walking over it
  await player.collect();
  await player.walk(GARDEN_TO_PELLA);
  await page.getByRole('button', { name: 'Bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Bag' });
  await expect(bag.locator('.coins')).not.toHaveText('0');
  await bag.getByRole('button', { name: 'Done' }).click();

  await player.talk();
  await player.read('Take reward');
  // More if one blow defeated several
  await expect(page.locator('.vitals')).toContainText(/Level [2-4]/);
  await player.talk();
  await player.read('Accept');
  await expect(tracker).toContainText('The First Expedition');
  await page.screenshot({ path: test.info().outputPath('quest.png') });

  await player.walk(PELLA_TO_GARDEN.slice(0, 3));
  await player.walk([[1330, 455]]);
  await player.lean(1, 0);
  await expect.poll(map, { timeout: 15_000 }).toBe('clovermeadow');
  await player.lean(0, 0);
  await expect(tracker).toContainText('1 / 1');
  await player.walk(TO_BOARS);
  const isDone = async () => (await tracker.innerText()).includes('Go back to Pella');
  for (let i = 0; i < 16 && !(await isDone()); i++) {
    try {
      await player.getReady();
      await player.fight(true, 'mossback-boar');
      await player.collect();
      if ((await player.hp()) < 90) await player.drink();
    } catch (error) {
      // Boars are strong. Whoever is defeated keeps the progress and comes back
      if ((await player.hp()) > 0) throw error;
      await player.lean(0, 0);
      await player.getReady();
      await player.walk(TO_BOARS);
    }
  }
  await player.getReady();
  await expect(tracker).toContainText('Go back to Pella');

  // Back to Pella, who gives something that can be worn
  await player.walk([...TO_BOARS].reverse());
  await player.walk([[200, 500]]);
  await player.lean(-1, 0);
  await expect.poll(map, { timeout: 15_000 }).toBe('sunhaven-port');
  await player.lean(0, 0);
  await player.walk(GARDEN_TO_PELLA.slice(1));
  await player.talk();
  await player.read('Take reward');
  await expect(tracker).toHaveCount(0);
  await page.getByRole('button', { name: 'Gear' }).click();
  await page.getByRole('button', { name: 'Looks', exact: true }).click();
  await page.getByRole('button', { name: 'Clover Charm' }).click();
  await expect.poll(async () => (await player.status()).layers).toContain('clover-charm');

  // The charm also makes stronger, once it is used
  await page.getByRole('button', { name: 'Strength', exact: true }).click();
  const critical = page.locator('.stats div', { hasText: 'Critical' }).locator('dd');
  const before = Number.parseFloat(await critical.innerText());
  const best = page.getByRole('button', { name: 'Use the strongest' });
  await best.click();
  await expect(best).toBeDisabled();
  await expect(page.getByRole('button', { name: /^Clover Charm Rare/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(Number.parseFloat(await critical.innerText())).toBeGreaterThan(before);
  await page.screenshot({ path: test.info().outputPath('strength.png') });
  expect(errors).toEqual([]);
});

test('has five skills, and a dash that breaks them off', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  const state = async () => (await player.status()).state;
  for (const [button, id] of [
    ['skill-1', 'crescent-strike'],
    ['skill-2', 'shield-bash'],
    ['skill-3', 'bulwark'],
    ['skill-4', 'dawn-rally'],
    ['skill-5', 'lumen-nova'],
  ] as const) {
    await player.press(button);
    await expect.poll(state, id).toBe(id);
    await player.release(button);
    if (id !== 'lumen-nova') await expect.poll(state).toBe('idle');
  }
  // In the middle of the biggest skill
  const at = await player.status();
  await player.tap('dash');
  await expect.poll(state).toBe('idle');
  const after = await player.status();
  expect(Math.hypot(after.x - at.x, after.y - at.y)).toBeGreaterThan(60);
  await expect.poll(async () => (await player.status()).auras).toBe('dawn-rally');
  expect(errors).toEqual([]);
});

for (const [calling, basic, skills, aura] of [
  [
    'Acolyte',
    'glimmer',
    ['lumen-bolt', 'mending-bloom', 'thorn-garden', 'sanctuary-pulse', 'dawnfall'],
    '',
  ],
  [
    'Scout',
    'quick-shot',
    ['piercing-shot', 'feather-fan', 'snare-trap', 'falcon-eye', 'falcon-rain'],
    'falcon-eye',
  ],
  [
    'Apprentice',
    'star-dart',
    ['ember-orb', 'arc-lightning', 'frost-ring', 'star-veil', 'falling-star'],
    'star-veil',
  ],
  [
    'Swiftblade',
    'reed-cut',
    ['skimming-cut', 'three-swallows', 'crosswind', 'still-water', 'hundred-wings'],
    'still-water',
  ],
  [
    'Banneret',
    'broad-swing',
    ['oath-cleave', 'millwheel', 'falling-gate', 'unbowed', 'last-verdict'],
    'unbowed',
  ],
  [
    'Twinfang',
    'twin-bite',
    ['fang-flurry', 'cross-rend', 'whirling-fangs', 'wild-tempo', 'dance-of-embers'],
    'wild-tempo',
  ],
  [
    'Stillfist',
    'open-palm',
    ['stonebreaker', 'willow-kicks', 'still-breath', 'temple-bell', 'thousand-palms'],
    'still-breath',
  ],
  [
    'Starsage',
    'star-seed',
    ['three-comets', 'deep-well', 'thunderhead', 'star-chart', 'nine-stars'],
    'star-chart',
  ],
  [
    'Dawnkeeper',
    'wick-light',
    ['halo-toss', 'feather-ward', 'morning-hymn', 'telling-light', 'second-morning'],
    'second-morning',
  ],
  [
    'Wellcaller',
    'ladle-toss',
    ['call-droplings', 'call-drum-toad', 'moonwell', 'overflow', 'call-tidewhale'],
    '',
  ],
  [
    'Beastfriend',
    'acorn-shot',
    ['fetch', 'hedgehog-roll', 'honey-treat', 'kites-above', 'wild-heart'],
    'honey-treat',
  ],
  // The last skill ends the hiding, so nothing shines afterwards
  [
    'Duskblade',
    'quiet-cut',
    ['thrown-thorns', 'behind-you', 'dusk-mist', 'veil-of-dusk', 'last-light'],
    '',
  ],
] as const)
  test(`the ${calling} fights with skills of their own`, async ({ page, hasTouch }) => {
    const errors = watchForErrors(page);
    const player = await TestPlayer.start(page, hasTouch, calling);
    const state = async () => (await player.status()).state;
    const tryOut = async (button: Parameters<TestPlayer['press']>[0], id: string) => {
      await player.press(button);
      // Some skills are over in half a second
      await expect.poll(state, { message: id, intervals: [50] }).toBe(id);
      await player.release(button);
      await expect.poll(state).toBe('idle');
    };
    await tryOut('attack', basic);
    for (const [i, id] of skills.entries()) await tryOut(`skill-${i + 1}` as 'skill-1', id);
    await expect.poll(async () => (await player.status()).auras).toBe(aura);
    const at = await player.status();
    await player.tap('dash');
    await expect
      .poll(async () => {
        const { x, y } = await player.status();
        return Math.hypot(x - at.x, y - at.y);
      })
      .toBeGreaterThan(60);
    await player.walk(TO_GARDEN.slice(1));
    await player.fight(true);
    expect(await player.defeated()).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });

test('who is called comes, follows, and fights alone', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch, 'Wellcaller');
  const names = async () => (await player.status()).helpers.replace(/ [^,]*/g, '');
  expect(await names()).toBe('');
  await player.tap('skill-1');
  await expect.poll(names).toBe('dropling,dropling');
  await player.walk(TO_GARDEN.slice(1, 4));
  expect(await names()).toBe('dropling,dropling');
  // New ones for the fight, still away from the monsters. The skill hurts nobody by itself
  await expect(async () => {
    await player.tap('skill-1');
    expect((await player.status()).state).toBe('call-droplings');
  }).toPass({ timeout: 14_000, intervals: [300] });
  await player.walk(TO_GARDEN.slice(4));
  // Nobody presses anything any more. How much it hurts is a matter of the unit tests
  await expect
    .poll(async () => (await player.status()).helpers, { timeout: 15_000, intervals: [50] })
    .toContain('dropling-spit');
  expect(errors).toEqual([]);
});

test('every set can be worn at once and has its own aura', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  await page.getByRole('button', { name: 'Gear' }).click();
  for (const name of ['Dawnfeather', 'Emberwyrm', 'Moonwhisper', 'Tidewarden']) {
    await page.getByRole('button', { name: `Wear the whole ${name} set` }).click();
    await expect.poll(async () => (await player.status()).auras).toBe(name.toLowerCase());
  }
  expect(errors).toEqual([]);
});

test('Bulwark and a complete set shine around the hero', async ({ page, hasTouch }) => {
  const errors = watchForErrors(page);
  const player = await TestPlayer.start(page, hasTouch);
  const auras = async () => (await player.status()).auras;
  await player.press('skill-3');
  const effects = page.getByRole('list', { name: 'Active effects' });
  await expect(effects).toContainText('Bulwark');
  await player.release('skill-3');
  await expect.poll(auras).toBe('bulwark');

  await page.getByRole('button', { name: 'Gear' }).click();
  const panel = page.getByRole('dialog', { name: 'Gear' });
  const put = (name: string) => panel.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  for (const name of ['Tidebreaker', 'Tide Shield', 'Tidewarden Helm', 'Tidewarden Plate'])
    await put(name);
  for (const name of ['Tidewarden Gauntlets', 'Tidewarden Greaves']) await put(name);
  await expect(panel).toContainText('Tidewarden set 6 / 7');
  expect(await auras()).not.toContain('tidewarden');
  await put('Tidewarden Cloak');
  await expect.poll(auras).toBe('tidewarden bulwark');
  await put('Lantern Robe'); // It covers the armour
  await expect.poll(auras).toBe('bulwark');
  await put('Lantern Robe');
  await panel.getByRole('button', { name: 'Done' }).click();

  await expect(effects).toBeHidden({ timeout: 20_000 });
  await expect.poll(auras).toBe('tidewarden');
  expect(errors).toEqual([]);
});

test('a hero who does nothing is defeated and gets up again', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.walk(TO_GARDEN);
  const defeat = page.getByRole('alertdialog', { name: 'You were defeated' });
  await expect(defeat).toBeVisible({ timeout: 60_000 });
  await defeat.getByRole('button', { name: 'Get up again' }).click();
  await expect(defeat).toBeHidden();
  expect(await player.hp()).toBe(120);
  await expect.poll(async () => (await player.status()).y).toBeGreaterThan(640);
});

test('pause stops the world, and leaving starts a new one', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.walk(TO_PELLA);
  await page.getByRole('button', { name: 'Pause' }).click();
  const menu = page.getByRole('dialog', { name: 'Paused' });
  await expect(menu).toBeVisible();
  const at = await player.status();
  if (!hasTouch) await page.keyboard.press('d', { delay: 200 });
  expect((await player.status()).x).toBe(at.x);
  await menu.getByRole('button', { name: 'Resume' }).click();
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Pause' }).click();
  await menu.getByRole('button', { name: 'Leave to title' }).click();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(async () => (await player.status()).y).toBe(672);
});

test('settings are kept, and reduced effects still play', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#debug');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Picture' }).click();
  await expect(page.getByRole('switch', { name: 'Reduced motion' })).toBeChecked();
  await page.getByRole('button', { name: 'Low', exact: true }).click();
  await page.getByRole('switch', { name: 'Bright flashes' }).click();
  const flashes = await page.getByRole('switch', { name: 'Bright flashes' }).isChecked();
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Picture' }).click();
  await expect(page.getByRole('button', { name: 'Low', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(await page.getByRole('switch', { name: 'Bright flashes' }).isChecked()).toBe(flashes);
  await page.getByRole('button', { name: 'Done' }).click();
  const player = await TestPlayer.start(page, hasTouch);
  await player.press('skill-1');
  await expect.poll(async () => (await player.status()).sprites).toBeGreaterThan(2);
  await player.release('skill-1');
});

test('turning the phone keeps the game', async ({ page, hasTouch }) => {
  const player = await TestPlayer.start(page, hasTouch);
  await player.walk(TO_PELLA);
  const at = await player.status();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width: height, height: width });
  await expect
    .poll(async () => (await page.locator('.game canvas').boundingBox())?.width)
    .toBeGreaterThanOrEqual(height);
  expect((await player.status()).x).toBe(at.x);
  await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
});

test('changes a key', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'phones have no keys');
  await page.goto('/#debug');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Controls' }).click();
  await page.getByRole('button', { name: 'Attack: Space. Change' }).click();
  await page.keyboard.press('g');
  await page.getByRole('button', { name: 'Done' }).click();
  const player = await TestPlayer.start(page, false);
  await page.keyboard.down('g');
  await expect.poll(async () => (await player.status()).state).toBe('sword-swing');
  await page.keyboard.up('g');
});
