import { defineConfig, devices } from '@playwright/test';

// Dedicated port so tests never reuse a running `npm run dev` server on 4321.
const PORT = Number(process.env.PW_PORT ?? 4329);
const isCI = Boolean(process.env.CI);
// Locally, PW_CHANNEL=chrome reuses the installed Google Chrome instead of downloading a build.
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: 2,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  // TEMPORARY (P0 only): the legacy client-only app needs >5 s to hydrate under parallel CPU load
  // (baseline TBT 9 s on mobile). P2 server-renders content and this returns to the 5 s default.
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npm run preview -- --port ${PORT} --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      testIgnore: /software-gl\.spec/,
      use: { ...devices['Desktop Chrome'], channel },
    },
    {
      name: 'software-gl-chromium',
      testMatch: /software-gl\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        channel,
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
      },
    },
    {
      name: 'desktop-firefox',
      testIgnore: /software-gl\.spec/,
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'desktop-webkit',
      testIgnore: /software-gl\.spec/,
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'tablet-webkit',
      testIgnore: /software-gl\.spec/,
      use: { ...devices['iPad (gen 11)'] },
    },
    { name: 'iphone-webkit', testIgnore: /software-gl\.spec/, use: { ...devices['iPhone 15'] } },
    {
      name: 'android-chromium',
      testIgnore: /software-gl\.spec/,
      use: { ...devices['Pixel 7'], channel },
    },
  ],
});
