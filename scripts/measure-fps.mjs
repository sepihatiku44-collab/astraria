// Measures the speed of the game in a real browser: npm run build && npm run measure
// It writes the numbers for docs/test-plan.md.
/* global window, WebGLRenderingContext, WebGL2RenderingContext */
import { chromium, devices } from '@playwright/test';
import { preview } from 'vite';

const PORT = 4175;
/** How much slower the processor is made. 4 is about the speed of a cheap phone. */
const SLOWER = [1, 4];
const ALL_NEW_GEAR = [
  ...['Tidebreaker', 'Tide Shield', 'Tidewarden Helm', 'Tidewarden Plate'],
  ...['Tidewarden Gauntlets', 'Tidewarden Greaves', 'Tidewarden Cloak'],
];
const phone = { ...devices['iPhone 14 landscape'] };
delete phone.defaultBrowserType; // Chromium is the browser that can be made slower

/** Runs in the page before the game: counts draw calls and the work of every frame. */
function watchFrames() {
  const frame = { calls: 0, frames: [] };
  window.watch = frame;
  for (const type of [WebGLRenderingContext, WebGL2RenderingContext]) {
    for (const name of ['drawElements', 'drawArrays']) {
      const draw = type.prototype[name];
      type.prototype[name] = function (...args) {
        frame.calls++;
        return draw.apply(this, args);
      };
    }
  }
  const request = window.requestAnimationFrame.bind(window);
  let last = 0;
  window.requestAnimationFrame = (callback) =>
    request((now) => {
      frame.calls = 0;
      const start = performance.now();
      callback(now);
      const workMs = performance.now() - start;
      if (last > 0) frame.frames.push({ gapMs: now - last, workMs, calls: frame.calls });
      last = now;
    });
}

const share = (list, part) => list[Math.min(list.length - 1, Math.floor(list.length * part))];
function summarize(frames) {
  const sorted = (key) => frames.map((frame) => frame[key]).sort((a, b) => a - b);
  const gaps = sorted('gapMs');
  const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  return {
    fps: (1000 / average).toFixed(1),
    'frame ms': average.toFixed(2),
    '95 %': share(gaps, 0.95).toFixed(1),
    slowest: gaps.at(-1).toFixed(1),
    'work ms': share(sorted('workMs'), 0.5).toFixed(2),
    'work 95 %': share(sorted('workMs'), 0.95).toFixed(2),
    'draw calls': `${share(sorted('calls'), 0.5)} to ${sorted('calls').at(-1)}`,
  };
}

const table = {};
const server = await preview({
  root: 'apps/web',
  logLevel: 'error',
  preview: { port: PORT, strictPort: true },
});
try {
  const browser = await chromium.launch();
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  await page.addInitScript(watchFrames);
  await page.addInitScript(() => {
    localStorage.setItem('aetheria-settings', JSON.stringify({ effects: 'high' }));
  });
  const start = async (calling) => {
    await page.goto(`http://localhost:${PORT}/`);
    await page.getByRole('button', { name: 'Play' }).click();
    await page.getByRole('radio', { name: calling }).click();
    await page.getByRole('button', { name: `Start as ${calling}` }).click();
    await page.locator('.vitals').waitFor();
  };
  await start('Squire');
  const session = await context.newCDPSession(page);
  const measure = async (name, milliseconds) => {
    await page.evaluate(() => (window.watch.frames.length = 0));
    await page.waitForTimeout(milliseconds);
    table[name] = summarize(await page.evaluate(() => window.watch.frames));
  };
  for (const rate of SLOWER) {
    const speed = rate === 1 ? '' : `, processor ${rate}× slower`;
    await session.send('Emulation.setCPUThrottlingRate', { rate });
    const [there, back] = rate === 1 ? ['w', 's'] : ['s', 'w'];
    await page.keyboard.down(there);
    await measure(`walking${speed}`, 2000);
    await page.keyboard.up(there);
    await page.keyboard.press('1');
    await measure(`Crescent Strike${speed}`, 1600);
    if (rate === 1) {
      await page.keyboard.press('c');
      for (const name of ALL_NEW_GEAR) await page.getByRole('button', { name }).click();
      await page.getByRole('button', { name: 'Done' }).click();
    }
    await page.keyboard.press('3'); // Now both auras shine
    await page.waitForTimeout(500);
    await page.keyboard.down(back);
    await measure(`walking with both auras${speed}`, 2000);
    await page.keyboard.up(back);
    await page.waitForTimeout(rate === 1 ? 16_000 : 0); // Both skills cool down
  }
  // The slow speed stays on: the biggest skills of the others, one after the other
  for (const [calling, ...keys] of [
    ['Acolyte', '4', '5'],
    ['Scout', '4', '5'],
    ['Apprentice', '3', '5'],
    ['Swiftblade', '2', '5'],
    ['Twinfang', '1', '5'],
    ['Duskblade', '3', '5'],
    ['Stillfist', '4', '5'],
    ['Starsage', '3', '5'],
    ['Dawnkeeper', '4', '5'],
    ['Wellcaller', '4', '5'],
    ['Beastfriend', '4', '5'],
  ]) {
    await start(calling);
    await page.waitForTimeout(500);
    await page.keyboard.press(keys[0]);
    await page.waitForTimeout(700);
    await page.keyboard.press(keys[1]);
    await measure(`${calling}, two big skills, processor ${SLOWER.at(-1)}× slower`, 2200);
  }
  await browser.close();
  console.table(table);
} finally {
  await server.close();
}
