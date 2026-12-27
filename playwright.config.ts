import { defineConfig } from '@playwright/test';
import { env } from './src/config/env';

const isCI = !!process.env.CI;
// Visible Chromium runs fill the screen; headless runs keep Playwright's fixed default size.
const maximised = env.headed && env.browser === 'chromium';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a retry would hide exactly the flakiness the reviewers care about.
  retries: 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  projects: [
    {
      name: 'ui',
      testDir: './tests/ui',
      use: {
        browserName: env.browser,
        baseURL: env.baseUrl,
        headless: !env.headed,
        launchOptions: {
          slowMo: env.slowMoMs,
          args: maximised ? ['--start-maximized'] : [],
        },
        ...(maximised && { viewport: null }),
        // SauceDemo ships stable `data-test` attributes; getByTestId() targets them.
        testIdAttribute: 'data-test',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
      },
    },
    {
      // Part 2: plain functions, no browser is launched.
      name: 'unit',
      testDir: './tests/unit',
    },
  ],
});
