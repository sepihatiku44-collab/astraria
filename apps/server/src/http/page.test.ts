import express from 'express';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { pageRoutes } from './page';

const outside = mkdtempSync(join(tmpdir(), 'aetheria-page-'));
const root = join(outside, 'page');
let server: Server;

beforeAll(async () => {
  mkdirSync(join(root, 'assets'), { recursive: true });
  writeFileSync(join(outside, 'secret.js'), 'secret');
  writeFileSync(join(outside, 'secret.js.br'), brotliCompressSync('secret'));
  writeFileSync(join(root, 'index.html'), 'hello');
  writeFileSync(join(root, 'assets/a-1.js'), 'plain');
  writeFileSync(join(root, 'assets/a-1.js.br'), brotliCompressSync('small'));
  await new Promise<void>((ready) => {
    server = express()
      .use(pageRoutes(root))
      .listen(0, '127.0.0.1', () => ready());
  });
});
afterAll(() => {
  server.close();
  rmSync(outside, { recursive: true });
});
const get = (path: string, encoding = 'br') =>
  fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, {
    headers: { 'accept-encoding': encoding },
  });

it('sends the page fresh, and its files once', async () => {
  const page = await get('/');
  expect(await page.text()).toBe('hello');
  expect(page.headers.get('cache-control')).toBe('no-cache');
  expect(page.headers.get('x-frame-options')).toBe('DENY');

  const script = await get('/assets/a-1.js');
  expect(await script.text()).toBe('small');
  expect(script.headers.get('content-type')).toContain('javascript');
  expect(script.headers.get('cache-control')).toContain('immutable');
  expect(await (await get('/assets/a-1.js', 'identity')).text()).toBe('plain');
});

it.each(['/../secret.js', '/%2e%2e/secret.js', '/..%2fsecret.js', '/nothing.js'])(
  'has no %s',
  async (path) => {
    expect((await get(path)).status).toBeGreaterThanOrEqual(400);
  },
);
