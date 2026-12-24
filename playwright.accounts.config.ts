import { defineConfig, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';

const PORT = 4174;
const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
) as { API_URL: string; PUBLISHABLE_KEY: string };

/**
 * The page with accounts, against the Supabase stack on this computer. Run "npm run db:start"
 * first. It needs Docker. The page is built with the address of that stack into its own folder.
 */
export default defineConfig({
  testDir: 'tests/accounts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 14 landscape'], browserName: 'chromium' } },
  ],
  webServer: {
    command:
      'npm run build -w @astraria/web -- --outDir dist-accounts --emptyOutDir && ' +
      `npm run preview -w @astraria/web -- --outDir dist-accounts --port ${PORT} --strictPort --bypass-lock`,
    port: PORT,
    env: {
      VITE_SUPABASE_URL: status.API_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
    },
  },
});
