import { defineConfig, devices } from '@playwright/test';

const ALONE = 4173;
const ONLINE = 4174;
const SERVER = 2568;
const online = {
  testMatch: 'online.spec.ts',
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${ONLINE}` },
};
const reuseExistingServer = !process.env.CI;

/**
 * Browser smoke tests. They run against the production build: run "npm run build" first. A second
 * build knows a game server, which runs here too, with test accounts and nothing that is kept.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${ALONE}`, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // The size, touch and pixel density of real phones, in Chromium. This is not real Safari.
    { name: 'iphone', use: { ...devices['iPhone 14 landscape'], browserName: 'chromium' } },
    { name: 'iphone-upright', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
    { name: 'android', use: { ...devices['Pixel 7 landscape'] } },
  ]
    .map((project): object => ({ ...project, testIgnore: 'online.spec.ts' }))
    .concat({ name: 'online', ...online }),
  webServer: [
    { command: 'npm run preview -w @aetheria/web', port: ALONE, reuseExistingServer },
    {
      command: `npm run build:online -w @aetheria/web && npm run preview:online -w @aetheria/web`,
      env: { VITE_SERVER_URL: `http://localhost:${SERVER}` },
      ...{ port: ONLINE, reuseExistingServer },
    },
    {
      command: 'npm start -w @aetheria/server',
      env: { NODE_ENV: 'test', PORT: `${SERVER}`, ALLOWED_ORIGINS: `http://localhost:${ONLINE}` },
      ...{ port: SERVER, reuseExistingServer },
    },
  ],
});
