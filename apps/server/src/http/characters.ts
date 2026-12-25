import { blockedNames, isKnownLook, startContent } from '@aetheria/content';
import { newPlayer, toState } from '@aetheria/game-rules';
import {
  appearanceSchema,
  characterNameSchema,
  contentIdSchema,
  isNameAllowed,
} from '@aetheria/shared';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import type { Tokens } from '../accounts/tokens';
import { Bucket } from '../realm/bucket';
import type { CharacterStore } from '../store/store';

const newCharacterSchema = z.strictObject({
  name: characterNameSchema,
  classId: contentIdSchema,
  look: appearanceSchema,
});
const signInSchema = z.strictObject({ name: z.string().trim().min(1).max(40) });
/** Nobody needs more: 20 at once, and then one every two seconds. */
const REQUESTS = { burst: 20, refillMs: 2000 };
const MAX_BUCKETS = 5000;

const STATUS = {
  'signed-out': 401,
  'too-many': 429,
  'bad-request': 400,
  'bad-name': 422,
  'bad-look': 422,
  'bad-class': 422,
  'name-taken': 409,
  full: 409,
  playing: 409,
  'no-character': 404,
} as const;
const refuse = (response: Response, error: keyof typeof STATUS) =>
  void response.status(STATUS[error]).json({ error });

interface Services {
  tokens: Tokens;
  store: CharacterStore;
  isPlaying(characterId: string): boolean;
}

/** The list of characters, before anybody is in the world. */
export function characterRoutes({ tokens, store, isPlaying }: Services): Router {
  const router = express.Router();
  const buckets = new Map<string, Bucket>();
  const mayAsk = (key: string) => {
    if (buckets.size > MAX_BUCKETS) buckets.clear();
    const bucket = buckets.get(key) ?? new Bucket(REQUESTS.burst, REQUESTS.refillMs);
    buckets.set(key, bucket);
    return bucket.take(Date.now());
  };
  router.use(express.json({ limit: '2kb' }));

  /** Only for signed-in players. */
  const own =
    (answer: (accountId: string, request: Request, response: Response) => Promise<unknown>) =>
    async (request: Request, response: Response) => {
      const token = /^Bearer (\S+)$/.exec(request.get('authorization') ?? '')?.[1];
      const accountId = await tokens.verify(token);
      if (!accountId) return refuse(response, 'signed-out');
      if (!mayAsk(accountId)) return refuse(response, 'too-many');
      await answer(accountId, request, response);
    };

  router.get(
    '/characters',
    own(async (accountId, _request, response) =>
      response.json({ characters: await store.list(accountId) }),
    ),
  );

  router.post(
    '/characters',
    own(async (accountId, request, response) => {
      const { data } = newCharacterSchema.safeParse(request.body);
      if (!data) return refuse(response, 'bad-request');
      const { name, classId, look } = data;
      if (!isNameAllowed(name, blockedNames)) return refuse(response, 'bad-name');
      if (!isKnownLook(look)) return refuse(response, 'bad-look');
      if (!startContent.heroes.some(({ id }) => id === classId))
        return refuse(response, 'bad-class');
      // Everybody begins with the same things, whatever the browser says
      const player = newPlayer(startContent, { id: '', name, classId, look });
      const [firstMap] = startContent.maps;
      if (!firstMap) throw new Error('There is no map');
      player.position = { ...firstMap.spawn };
      const made = await store.create(accountId, {
        ...{ name, classId, look, state: toState(player, firstMap.id) },
      });
      if (typeof made === 'string') return refuse(response, made);
      await store.note(accountId, made.id, 'character-created', { name });
      response.status(201).json({ character: made });
    }),
  );

  router.delete(
    '/characters/:id',
    own(async (accountId, request, response) => {
      const id = z.uuid().safeParse(request.params.id).data;
      if (id && isPlaying(id)) return refuse(response, 'playing');
      if (!id || !(await store.remove(accountId, id))) return refuse(response, 'no-character');
      await store.note(accountId, id, 'character-deleted');
      response.json({ ok: true });
    }),
  );

  const { issue } = tokens;
  if (issue)
    router.post('/dev/sign-in', async (request: Request, response: Response) => {
      const { data } = signInSchema.safeParse(request.body);
      if (!data) return refuse(response, 'bad-request');
      response.json({ token: await issue(data.name) });
    });

  // Never tells a stranger what went wrong inside. Express needs all four to know what this is
  router.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    if (response.headersSent) return next(error);
    const status = z.object({ status: z.int().min(400).max(499) }).safeParse(error).data?.status;
    if (!status) console.error('Request failed:', error);
    response.status(status ?? 500).json({ error: status ? 'bad-request' : 'unavailable' });
  });
  return router;
}
