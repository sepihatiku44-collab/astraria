import { startContent } from '@aetheria/content';
import { heroOf, heroStats, NO_INPUT, type PlayerInput } from '@aetheria/game-rules';
import { ROOM_NAME, type CharacterSummary, type ChatLine } from '@aetheria/shared';
import { matchMaker } from '@colyseus/core';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { developmentAccount } from '../../apps/server/src/accounts/tokens';
import { readConfig } from '../../apps/server/src/config';
import { startServer, type RunningServer } from '../../apps/server/src/server';
import { MemoryStore } from '../../apps/server/src/store/memory-store';
import { createDevelopmentAccount } from '../../apps/web/src/network/account';
import {
  GameServer,
  ServerProblem,
  type EndReason,
  type Visit,
} from '../../apps/web/src/network/game-server';

const look = heroOf(startContent, 'squire').look;
const store = new MemoryStore();
let server: RunningServer;
beforeAll(async () => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  server = await startServer(readConfig({ NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '0' }), {
    store,
  });
});
afterAll(() => server.stop());

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const visits: Player[] = [];
interface Player {
  visit: Visit;
  hero: CharacterSummary;
  chat: ChatLine[];
  states: string[];
  ends: EndReason[];
  input: PlayerInput;
  stop(): Promise<void>;
}

async function signIn(name: string) {
  const memory = new Map<string, string>();
  const url = `http://127.0.0.1:${server.port}`;
  const account = createDevelopmentAccount(url, {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => void memory.set(key, value),
    removeItem: (key) => void memory.delete(key),
  });
  expect(await account.signIn(name, '')).toEqual({ ok: true });
  return new GameServer(url, () => account.token());
}

/** A browser that plays, with its own clock. */
async function play(game: GameServer, hero: CharacterSummary): Promise<Player> {
  const player = { hero, chat: [], states: [], ends: [], input: NO_INPUT } as unknown as Player;
  player.visit = await game.enter(hero, {
    chat: (line) => player.chat.push(line),
    notice: () => undefined,
    state: (state) => player.states.push(state),
    end: (reason) => player.ends.push(reason),
  });
  const timer = setInterval(() => player.visit.game.step(player.input), 1000 / 60);
  player.stop = async () => {
    clearInterval(timer);
    await player.visit.leave();
  };
  visits.push(player);
  return player;
}
const stateOf = async (name: string, hero: CharacterSummary) =>
  (await store.load(developmentAccount(name), hero.id))?.state;

describe('characters', () => {
  it('are made, listed and deleted by their own account only', async () => {
    const [aina, bakar] = [await signIn('aina'), await signIn('bakar')];
    const hero = await aina.create('Aina', 'apprentice', {
      ...look,
      hair: 'hair-bob',
      skin: 'umber',
    });
    expect(hero).toMatchObject({
      name: 'Aina',
      classId: 'apprentice',
      level: 1,
      look: { skin: 'umber' },
    });
    expect(await aina.characters()).toEqual([hero]);
    expect(await bakar.characters()).toEqual([]);
    const code = (promise: Promise<unknown>) =>
      promise.then(
        () => 'ok',
        (error: unknown) => (error instanceof ServerProblem ? error.code : error),
      );
    expect(await code(bakar.create('AINA', 'squire', look))).toBe('name-taken');
    expect(await code(bakar.create('Adm1n', 'squire', look))).toBe('bad-name');
    expect(await code(bakar.create('Bakar', 'squire', { ...look, hair: 'hair-crown' }))).toBe(
      'bad-look',
    );
    expect(await code(bakar.create('Bakar', 'emperor', look))).toBe('bad-class');
    expect(await code(bakar.remove(hero.id))).toBe('no-character');
    expect(await code(bakar.enter(hero, {} as never))).toBe('no-character');
    for (const name of ['Two', 'Three']) await aina.create(`Aina${name}`, 'scout', look);
    expect(await code(aina.create('AinaFour', 'squire', look))).toBe('full');
    await aina.remove(hero.id);
    expect(await aina.characters()).toHaveLength(2);
  });

  it('nobody gets in without a real token', async () => {
    const url = `http://127.0.0.1:${server.port}`;
    for (const token of ['nonsense', 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.']) {
      const stranger = new GameServer(url, async () => token);
      await expect(stranger.characters()).rejects.toMatchObject({ code: 'signed-out' });
      await expect(
        stranger.enter(
          { id: developmentAccount('x'), name: 'X', classId: 'squire', look },
          {} as never,
        ),
      ).rejects.toMatchObject({ code: 'signed-out' });
    }
  });
});

describe('the world', () => {
  it('two players see each other move and talk, and progress is kept', async () => {
    const [ca, cb] = [await signIn('citra'), await signIn('dan')];
    const citra = await play(ca, await ca.create('Citra', 'squire', look));
    const dan = await play(cb, await cb.create('Dan', 'acolyte', { ...look, hairColour: 'sky' }));
    citra.input = { ...NO_INPUT, moveX: 1 };
    await wait(500);
    const seen = dan.visit.game.others.find(({ name }) => name === 'Citra');
    expect(seen?.walking).toBe(true);
    expect(citra.visit.game.others[0]?.look.hairColour).toBe('sky');
    citra.input = NO_INPUT;
    citra.visit.send('chat', { text: 'Hello!' });
    await wait(400);
    expect(dan.chat.map(({ text }) => text)).toEqual(['Hello!']);
    const { position } = citra.visit.game.world.player;
    expect(
      Math.hypot((seen?.position.x ?? 0) - position.x, (seen?.position.y ?? 0) - position.y),
    ).toBeLessThan(1);
    await citra.stop();
    await wait(150);
    expect(dan.visit.game.others).toHaveLength(0);
    expect(citra.ends).toEqual([]);
    const saved = await stateOf('citra', citra.hero);
    expect(saved?.x).toBe(Math.round(position.x));
    const again = await play(ca, citra.hero);
    expect(again.visit.game.world.player.position.x).toBe(saved?.x);
    await Promise.all([again.stop(), dan.stop()]);
  });

  it('a second browser takes over, with everything', async () => {
    const game = await signIn('elena');
    const hero = await game.create('Elena', 'squire', look);
    const first = await play(game, hero);
    const member = server.visits.realm.members.get(hero.id);
    if (!member) throw new Error('Not in the realm');
    member.player.coins = 77;
    const second = await play(game, hero);
    await wait(100);
    expect(first.ends).toEqual(['replaced']);
    expect(first.states).toEqual([]);
    expect(second.visit.game.world.player.coins).toBe(77);
    expect(
      [...server.visits.realm.members.values()].filter((m) => m.player.id === hero.id),
    ).toHaveLength(1);
    await second.stop();
  });

  it('a lost connection comes back to the same hero', async () => {
    const game = await signIn('farid');
    const hero = await game.create('Farid', 'squire', look);
    const farid = await play(game, hero);
    const member = server.visits.realm.members.get(hero.id);
    farid.input = { ...NO_INPUT, moveX: 1 };
    await wait(200);
    // As when a phone changes from Wi-Fi to mobile data
    const [listing] = await matchMaker.query({ name: ROOM_NAME });
    for (const client of matchMaker.getLocalRoomById(listing?.roomId ?? '').clients)
      (client.ref as unknown as { terminate(): void }).terminate();
    await wait(150);
    expect(farid.states).toEqual(['reconnecting']);
    expect(member?.connected).toBe(false);
    await wait(1500);
    expect(farid.states).toEqual(['reconnecting', 'online']);
    expect(server.visits.realm.members.get(hero.id)).toBe(member);
    const before = member?.player.position.x ?? 0;
    farid.input = { ...NO_INPUT, moveX: -1 };
    await wait(400);
    expect(member?.player.position.x).toBeLessThan(before - 20);
    await farid.stop();
    expect(server.visits.isPlaying(hero.id)).toBe(false);
  });

  it('found gear makes stronger, and the server lets nobody use what they have not found', async () => {
    const game = await signIn('gita');
    const hero = await game.create('Gita', 'squire', look);
    const saved = await store.load(developmentAccount('gita'), hero.id);
    if (!saved) throw new Error('Nothing was saved');
    const owned = { 'harbor-blade': 'epic', 'dawn-raiment': 'legendary' } as const;
    await store.save(hero.id, saved.version, { ...saved.state, owned });
    const gita = await play(game, hero);
    await wait(400);
    const { player, content } = gita.visit.game.world;
    const strength = () => heroStats({ content }, player);
    expect(player.owned).toEqual(owned);
    const before = strength();
    gita.visit.game.arm('emberfang', true); // not theirs
    gita.visit.game.arm('dawn-raiment', true); // from level 8
    gita.visit.game.arm('harbor-blade', false);
    await vi.waitFor(() => expect(player.armed).toEqual({ weapon: 'harbor-blade' }), 3000);
    await wait(200);
    expect(player.armed).toEqual({ weapon: 'harbor-blade' });
    expect(player.worn).toEqual(saved.state.worn);
    expect(strength().power).toBeGreaterThan(before.power);
    await gita.stop();
    expect((await stateOf('gita', hero))?.armed).toEqual({ weapon: 'harbor-blade' });
  });

  it('eight browsers fight for the same loot, and nothing is there twice', async () => {
    const names = Array.from({ length: 8 }, (_, i) => `Fighter${i}`);
    const team = await Promise.all(
      names.map(async (name) => {
        const game = await signIn(name);
        return play(game, await game.create(name, 'squire', look));
      }),
    );
    const { realm } = server.visits;
    const members = team.map(({ hero }) => {
      const member = realm.members.get(hero.id);
      if (!member) throw new Error('Not in the realm');
      return member;
    });
    const [first] = members;
    if (!first) throw new Error('Nobody is here');
    // Everybody stands around the weakest monster
    const steer = setInterval(() => {
      const target = first.zone.monsters.find(({ state }) => state !== 'dead');
      if (!target) return;
      team.forEach((player, i) => {
        const member = members[i];
        if (member) member.player.hp = 9999;
        const { x, y } = player.visit.game.world.player.position;
        const [dx, dy] = [target.position.x - x, target.position.y - y];
        const far = Math.hypot(dx, dy) || 1;
        const attack = far < 60 && !player.input.attack;
        player.input = { ...NO_INPUT, moveX: dx / far, moveY: dy / far, attack };
      });
    }, 50);
    // At least 6 seconds, and until most of them have helped: some always come too late for a monster
    const helped = () => members.filter(({ player }) => player.experience > 0).length;
    for (let i = 0; i < 50 && (i < 12 || helped() <= 3); i++) await wait(500);
    clearInterval(steer);
    for (const player of team) player.input = NO_INPUT;
    await wait(400);
    const experience = members.map(({ player }) => player.experience);
    expect(experience.filter((amount) => amount > 0).length).toBeGreaterThan(3);
    // The last loot may still be on its way to a browser, above all on a busy computer
    await vi.waitFor(
      () =>
        team.forEach(({ visit }, i) => {
          const { coins, bag, level, experience: points } = visit.game.world.player;
          expect({ coins, bag, level, points }).toEqual({
            coins: members[i]?.player.coins,
            bag: members[i]?.player.bag,
            level: members[i]?.player.level,
            points: members[i]?.player.experience,
          });
        }),
      { timeout: 5000, interval: 100 },
    );
    await Promise.all(team.map((player) => player.stop()));
    for (const [i, { hero }] of team.entries()) {
      const saved = await stateOf(names[i] ?? '', hero);
      expect(saved?.coins).toBe(members[i]?.player.coins);
      expect(saved?.experience).toBe(members[i]?.player.experience);
    }
    expect(realm.members.size).toBe(0);
  }, 45_000);
});
