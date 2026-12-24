import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readConfig } from './config';
import { startServer } from './server';

// The same path from src/ (development) and dist/ (production)
const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

try {
  const config = readConfig(process.env);
  const { port, stop } = await startServer(config);
  console.log(`Aetheria server ready: http://localhost:${port}/health (${config.NODE_ENV})`);
  if (!config.SUPABASE_URL) console.log('Development sign-in: any name is an account.');
  if (!config.DATABASE_URL) console.log('No DATABASE_URL: characters are lost at the end.');

  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM'] as const)
    process.on(signal, () => {
      if (stopping) return;
      stopping = true;
      stop().then(
        () => process.exit(0),
        (error: unknown) => {
          console.error('Not everything could be saved:', error);
          process.exit(1);
        },
      );
    });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
