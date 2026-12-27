/**
 * All environment-specific settings live here. Every value can be overridden
 * with an environment variable, so tests never contain URLs or browser names.
 */
const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
export type BrowserName = (typeof BROWSERS)[number];

function readBrowser(value: string | undefined): BrowserName {
  const browser = (value ?? 'chromium').trim().toLowerCase();
  if (!(BROWSERS as readonly string[]).includes(browser)) {
    throw new Error(`BROWSER must be one of ${BROWSERS.join(', ')}; got "${value}"`);
  }
  return browser as BrowserName;
}

function readPositiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer (milliseconds); got "${raw}"`);
  }
  return value;
}

export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://www.saucedemo.com',
  browser: readBrowser(process.env.BROWSER),
  headed: process.env.HEADED === '1',
  // Pause after each browser action, for watching a run. 0 = full speed.
  slowMoMs: readPositiveInt('SLOW_MO_MS', 0),
  // Public practice password, printed on the SauceDemo login page.
  password: process.env.SAUCE_PASSWORD ?? 'secret_sauce',
  // performance_glitch_user takes ~5 s to log in; this is an upper bound, not a sleep.
  slowUserTimeoutMs: readPositiveInt('SLOW_USER_TIMEOUT_MS', 20_000),
} as const;
