import { env } from '../../src/config/env';
import { test } from '../../src/fixtures/test';
import type { InventoryPage } from '../../src/pages/InventoryPage';
import type { LoginPage } from '../../src/pages/LoginPage';
import loginCases from '../../test-data/login-cases.json';

interface LoginCase {
  title: string;
  username: string;
  /** Omitted: use the configured practice password. */
  password?: string;
  /** null: the login should succeed. */
  expectedError: string | null;
}

async function expectLoginOutcome(
  testCase: LoginCase,
  pages: { loginPage: LoginPage; inventoryPage: InventoryPage },
): Promise<void> {
  if (testCase.expectedError === null) {
    await pages.inventoryPage.expectLoaded();
    return;
  }
  await pages.loginPage.expectError(testCase.expectedError);
  await pages.loginPage.expectStillOnLoginPage();
}

// One test body, run once for each row of test-data/login-cases.json.
for (const testCase of loginCases as LoginCase[]) {
  test(`login: ${testCase.title}`, async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.login(testCase.username, testCase.password ?? env.password);

    await expectLoginOutcome(testCase, { loginPage, inventoryPage });
  });
}
