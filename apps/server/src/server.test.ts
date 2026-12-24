import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { readConfig } from './config';
import { startServer, type RunningServer } from './server';

const GOOD = 'https://game.test';
const BAD = 'https://evil.test';
let server: RunningServer;

beforeAll(async () => {
  server = await startServer(
    readConfig({ NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '0', ALLOWED_ORIGINS: GOOD }),
  );
});
afterAll(() => server.stop());

const url = (path: string) => `http://127.0.0.1:${server.port}${path}`;
const allowOrigin = (response: Response) => response.headers.get('access-control-allow-origin');

/** Opens a WebSocket and reports how the server answered. */
function connect(origin: string): Promise<number | 'open'> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://127.0.0.1:${server.port}/room/session`, { origin });
    socket.on('open', () => {
      socket.terminate();
      resolve('open');
    });
    socket.on('unexpected-response', (request, response) => {
      request.destroy();
      resolve(response.statusCode ?? 0);
    });
    socket.on('error', reject);
  });
}

describe('server', () => {
  it('answers the health check', async () => {
    const response = await fetch(url('/health'));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'ok', players: 0 });
    expect(response.headers.get('x-powered-by')).toBeNull();
  });

  it.each(['/health', '/matchmake/joinOrCreate/anything'])(
    'lets only allowed websites read %s',
    async (path) => {
      const ask = (origin: string) =>
        fetch(url(path), { method: 'OPTIONS', headers: { origin } }).then(allowOrigin);
      expect(await ask(BAD)).not.toBe(BAD);
      expect(await ask(BAD)).not.toBe('*');
      expect(await ask(GOOD)).toBe(GOOD);
    },
  );

  it('refuses a WebSocket from another website', async () => {
    expect(await connect(BAD)).toBe(403);
    expect(await connect(GOOD)).toBe('open');
  });

  it.each(['create/realm', 'joinOrCreate/realm', 'join/realm', 'join/meadow'])(
    'lets no stranger %s',
    async (path) => {
      const response = await fetch(url(`/matchmake/${path}`), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      expect(response.ok).toBe(false);
    },
  );
});
