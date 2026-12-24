import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { PROTOCOL_VERSION } from '@astraria/shared';
import type { AddressInfo } from 'node:net';
import type { ServerConfig } from './config';
import { createOriginPolicy } from './security/origins';

const MAX_MESSAGE_BYTES = 4 * 1024;

export interface RunningServer {
  port: number;
  stop(): Promise<void>;
}

/**
 * Starts the realtime server. Phase 0 has a health check and the origin rules only:
 * there are no game rooms until Phase 4.
 */
export async function startServer(config: ServerConfig): Promise<RunningServer> {
  const origins = createOriginPolicy(config.ALLOWED_ORIGINS);
  matchMaker.controller.getCorsHeaders = (headers) =>
    origins.corsHeaders(headers.get('origin')) as ReturnType<
      typeof matchMaker.controller.getCorsHeaders
    >;

  const transport = new WebSocketTransport({
    maxPayload: MAX_MESSAGE_BYTES,
    beforeUpgrade: (request) =>
      origins.isAllowed(request.headers.get('origin'))
        ? undefined
        : new Response('Origin not allowed', { status: 403 }),
  });

  const server = new Server({
    transport,
    greet: false,
    express: (app) => {
      app.disable('x-powered-by');
      app.get('/health', (request, response) => {
        response.set(origins.corsHeaders(request.get('origin') ?? null));
        response.json({ status: 'ok', protocolVersion: PROTOCOL_VERSION });
      });
    },
  });
  await server.listen(config.PORT, config.HOST);

  return {
    port: (transport.server?.address() as AddressInfo).port,
    stop: () => server.gracefullyShutdown(false),
  };
}
