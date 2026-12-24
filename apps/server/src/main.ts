import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readConfig } from './config';
import { startServer } from './server';

// The same path from src/ (development) and dist/ (production)
const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

try {
  const config = readConfig(process.env);
  const { port } = await startServer(config);
  console.log(`Astraria server ready: http://localhost:${port}/health (${config.NODE_ENV})`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
