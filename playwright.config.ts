import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/** Browser smoke tests. They run against the production build: run "npm run build" first. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // The size, touch and pixel density of real phones, in Chromium. This is not real Safari.
    { name: 'iphone', use: { ...devices['iPhone 14 landscape'], browserName: 'chromium' } },
    { name: 'iphone-upright', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
    { name: 'android', use: { ...devices['Pixel 7 landscape'] } },
  ],
  webServer: {
    command: 'npm run preview -w @aetheria/web',
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
