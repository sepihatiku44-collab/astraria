// Measures the speed of every ultimate in a real browser: npm run build && npm run measure
// Names of classes after "--" measure only these: npm run measure -- mage priest
// The numbers for docs/performance.md come from here.
/* global window, location, WebGLRenderingContext, WebGL2RenderingContext */
import { chromium, devices } from '@playwright/test';
import { preview } from 'vite';

const PORT = 4175;
const ADDRESS = `http://localhost:${PORT}/#debug`;
const ALL = ['warrior', 'mage', 'assassin', 'archer', 'priest'];
/** How much slower the processor is made. 4 is about the speed of a cheap phone. */
const SLOWER = [1, 4];
const ULTIMATE_MS = 3600;

const wanted = process.argv.slice(2);
const classes = wanted.length > 0 ? wanted : ALL;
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
  for (const classId of classes) {
    const context = await browser.newContext(phone);
    const page = await context.newPage();
    await page.addInitScript(watchFrames);
    await page.addInitScript((id) => {
      localStorage.setItem('aetheria-settings', JSON.stringify({ classId: id, effects: 'high' }));
    }, classId);
    await page.goto(ADDRESS);
    await page.getByRole('button', { name: 'Practice' }).click();
    await page.locator('.vitals').waitFor();
    await page.evaluate(() => (location.hash = ''));
    const session = await context.newCDPSession(page);
    const measure = async (name, milliseconds) => {
      await page.evaluate(() => (window.watch.frames.length = 0));
      await page.waitForTimeout(milliseconds);
      table[name] = summarize(await page.evaluate(() => window.watch.frames));
    };
    for (const rate of SLOWER) {
      const speed = rate === 1 ? '' : `, processor ${rate}× slower`;
      await session.send('Emulation.setCPUThrottlingRate', { rate });
      if (classId === classes[0]) {
        await page.keyboard.down('d');
        await measure(`running${speed}`, 2200);
        await page.keyboard.up('d');
      }
      await page.keyboard.press('2');
      await measure(`${classId}, ultimate${speed}`, ULTIMATE_MS);
      if (rate === SLOWER.at(-1)) break;
      // A fresh run, so the next ultimate does not have to wait
      await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('button', { name: 'Leave to title' }).click();
      await page.getByRole('button', { name: 'Practice' }).click();
      await page.locator('.vitals').waitFor();
      await page.waitForTimeout(300);
    }
    await context.close();
  }
  await browser.close();
  console.table(table);
} finally {
  await server.close();
}
