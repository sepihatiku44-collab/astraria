import { matchMaker, Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { PROTOCOL_VERSION, ROOM_NAME } from '@aetheria/shared';
import { randomInt } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { developmentTokens, supabaseTokens, type Tokens } from './accounts/tokens';
import type { ServerConfig } from './config';
import { characterRoutes } from './http/characters';
import { pageRoutes } from './http/page';
import { createRealmRoom, Pace } from './realm/realm-room';
import { Visits } from './realm/visits';
import { createOriginPolicy } from './security/origins';
import { MemoryStore } from './store/memory-store';
import { PostgresStore } from './store/postgres-store';
import type { CharacterStore } from './store/store';

const MAX_MESSAGE_BYTES = 4 * 1024;

export interface RunningServer {
  port: number;
  visits: Visits;
  stop(): Promise<void>;
}

const tokensFor = ({ SUPABASE_URL }: ServerConfig): Tokens =>
  SUPABASE_URL ? supabaseTokens(SUPABASE_URL) : developmentTokens();
const storeFor = ({ DATABASE_URL }: ServerConfig): CharacterStore =>
  DATABASE_URL ? new PostgresStore(DATABASE_URL) : new MemoryStore();

/** Starts the realtime server: one realm with all maps, and the list of characters. */
export async function startServer(
  config: ServerConfig,
  { store = storeFor(config), tokens = tokensFor(config) } = {},
): Promise<RunningServer> {
  const origins = createOriginPolicy(config.ALLOWED_ORIGINS);
  matchMaker.controller.getCorsHeaders = (headers) =>
    origins.corsHeaders(headers.get('origin')) as ReturnType<
      typeof matchMaker.controller.getCorsHeaders
    >;
  // Browsers may only go into the realm that is there, not make rooms
  matchMaker.controller.exposedMethods = ['join', 'reconnect'];

  const visits = new Visits(store, randomInt(2 ** 31));
  const pace = new Pace();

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
    gracefullyShutdown: false,
    express: (app) => {
      app.disable('x-powered-by');
      app.use((request, response, next) => {
        response.set(origins.corsHeaders(request.get('origin') ?? null));
        if (request.method === 'OPTIONS') response.sendStatus(204);
        else next();
      });
      app.get('/health', (_request, response) => {
        const players = visits.realm.members.size;
        response.json({ status: 'ok', protocolVersion: PROTOCOL_VERSION, players, ...pace.report });
      });
      const isPlaying = (id: string) => visits.isPlaying(id);
      app.use(characterRoutes({ tokens, store, isPlaying }));
      if (config.PAGE_DIR) app.use(pageRoutes(config.PAGE_DIR));
    },
  });
  server.define(ROOM_NAME, createRealmRoom(tokens, visits, pace));
  await server.listen(config.PORT, config.HOST);
  await matchMaker.createRoom(ROOM_NAME, {});

  return {
    port: (transport.server?.address() as AddressInfo).port,
    visits,
    async stop() {
      // Everybody is saved before the store closes
      await visits.endAll();
      await server.gracefullyShutdown(false);
      await store.close();
    },
  };
}
