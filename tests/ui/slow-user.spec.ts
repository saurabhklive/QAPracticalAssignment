import { env } from '../../src/config/env';
import { USERS } from '../../src/data/users';
import { test } from '../../src/fixtures/test';

test('performance_glitch_user: the product list loads', async ({ loginAs, inventoryPage }) => {
  await loginAs(USERS.performanceGlitch);

  // No sleep: the checks retry until the products are shown. The longer timeout
  // is an upper bound for this known-slow user; the test moves on as soon as the page is ready.
  await inventoryPage.expectLoaded({ timeout: env.slowUserTimeoutMs });
});
