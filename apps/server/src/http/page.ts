import express, { Router } from 'express';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const YEAR = 365 * 24 * 60 * 60;

/** The page of the game. Files in assets/ have their content in their name and never change. */
export function pageRoutes(folder: string): Router {
  const root = resolve(folder);
  const router = Router();
  router.use((request, response, next) => {
    response.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    // scripts/compress-page.mjs made these: a quarter of the size to download
    const path = request.path === '/' ? '/index.html' : request.path;
    const safe = /^\/[\w-]+(\/[\w-]+)*\.(html|js|css|svg)$/.test(path);
    if (safe && request.acceptsEncodings('br') && existsSync(join(root, `${path}.br`))) {
      response.type(path.slice(path.lastIndexOf('.')));
      response.set({ 'Content-Encoding': 'br', Vary: 'Accept-Encoding' });
      request.url = `${path}.br`;
    }
    next();
  });
  router.use(
    express.static(root, {
      setHeaders: (response, file) => {
        const forever = file.startsWith(join(root, 'assets'));
        const cache = forever ? `public, max-age=${YEAR}, immutable` : 'no-cache';
        response.setHeader('Cache-Control', cache);
      },
    }),
  );
  return router;
}
