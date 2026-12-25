/**
 * How the realm feels with many players: npx tsx scripts/measure-crowd.ts [players] [seconds]
 * Run "npm run build" first. It starts a server of its own, with test accounts and nothing kept.
 */
import { startContent } from '@aetheria/content';
import { NO_INPUT, type PlayerInput } from '@aetheria/game-rules';
import { spawn } from 'node:child_process';
import { createDevelopmentAccount } from '../apps/web/src/network/account';
import { GameServer, type Visit } from '../apps/web/src/network/game-server';

const [players = 10, seconds = 20] = process.argv.slice(2).map(Number);
const PORT = 2571;
const url = `http://127.0.0.1:${PORT}`;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
console.info = () => undefined;

const server = spawn('node', ['apps/server/dist/main.js'], {
  env: { ...process.env, NODE_ENV: 'test', PORT: `${PORT}`, SUPABASE_URL: '', DATABASE_URL: '' },
  stdio: ['ignore', 'ignore', 'inherit'],
});
try {
  for (let i = 0; i < 40; i++) {
    if (
      await fetch(`${url}/health`).then(
        ({ ok }) => ok,
        () => false,
      )
    )
      break;
    await wait(250);
  }
  const visits: Visit[] = [];
  let [bytes, corrections, steps] = [0, 0, 0];
  for (let i = 0; i < players; i++) {
    const memory = new Map<string, string>();
    const account = createDevelopmentAccount(url, {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => void memory.set(key, value),
      removeItem: (key) => void memory.delete(key),
    });
    await account.signIn(`crowd${i}`, '');
    const game = new GameServer(url, () => account.token());
    const name = `Crowd${String.fromCharCode(65 + (i % 26), 65 + Math.floor(i / 26))}`;
    const nothing = () => undefined;
    const kind = startContent.heroes[i % startContent.heroes.length];
    if (!kind) throw new Error('There are no heroes');
    const hero = await game.create(name, kind.id, kind.look);
    const visit = await game.enter(hero, {
      ...{ chat: nothing, notice: nothing, state: nothing, end: nothing },
    });
    const { tick } = visit.game;
    visit.game.tick = (message) => {
      bytes += JSON.stringify(message).length;
      tick.call(visit.game, message);
    };
    visits.push(visit);
  }
  // Everybody walks to and fro, attacks, and uses their skills
  const timer = setInterval(() => {
    const now = performance.now() / 1000;
    visits.forEach(({ game }, i) => {
      const input: PlayerInput = {
        ...{ ...NO_INPUT, moveX: Math.sin(now + i), moveY: Math.cos(now * 0.7 + i) },
        attack: (steps + i * 7) % 50 === 0,
        skillSlot: (steps + i * 7) % 90 === 45 ? 1 + (Math.floor(steps / 90) % 5) : null,
      };
      game.step(input);
      if (Math.hypot(game.nudge.x, game.nudge.y) > 4) corrections++;
    });
    steps++;
  }, 1000 / 60);
  bytes = 0;
  await wait(seconds * 1000);
  clearInterval(timer);
  const health: unknown = await (await fetch(`${url}/health`)).json();
  console.log(health);
  console.log({
    players,
    kilobytesPerSecondEach: Number((bytes / players / seconds / 1024).toFixed(1)),
    correctedStepsPercent: Number(((100 * corrections) / (steps * players)).toFixed(2)),
  });
  await Promise.all(visits.map((visit) => visit.leave()));
} finally {
  server.kill();
}
