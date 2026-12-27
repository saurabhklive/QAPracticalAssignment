import { USERS } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/test';
import type { CustomerInfo } from '../../src/pages/CheckoutInfoPage';
import { formatCents, sum } from '../../src/utils/money';

const PRODUCTS = ['Sauce Labs Backpack', 'Sauce Labs Bolt T-Shirt'];
const CUSTOMER: CustomerInfo = { firstName: 'Test', lastName: 'Buyer', postalCode: '560001' };

test('checkout totals: item total is the sum of the prices, total is item total plus tax', async ({
  loginAs,
  inventoryPage,
  cartPage,
  checkoutInfoPage,
  checkoutOverviewPage,
  checkoutCompletePage,
}) => {
  await loginAs(USERS.standard);
  await inventoryPage.expectLoaded();

  // Prices are read from the product list at run time, never hard-coded.
  const addedPrices: number[] = [];
  for (const product of PRODUCTS) {
    addedPrices.push(await inventoryPage.getPriceInCents(product));
    await inventoryPage.addToCart(product);
  }
  await expect(inventoryPage.header.cartBadge, 'cart badge should count both products').toHaveText(
    String(PRODUCTS.length),
  );

  await inventoryPage.header.openCart();
  await cartPage.expectLoaded();
  await expect(cartPage.itemNames).toHaveText(PRODUCTS);
  await cartPage.checkout();

  await checkoutInfoPage.expectLoaded();
  await checkoutInfoPage.fillAndContinue(CUSTOMER);

  await checkoutOverviewPage.expectLoaded();
  await expect(checkoutOverviewPage.itemNames).toHaveText(PRODUCTS);
  const totals = await checkoutOverviewPage.getTotals();

  expect(
    formatCents(totals.itemTotal),
    `item total should equal the sum of ${addedPrices.map(formatCents).join(' + ')}`,
  ).toBe(formatCents(sum(addedPrices)));
  expect(
    formatCents(totals.total),
    `total should equal item total ${formatCents(totals.itemTotal)} + tax ${formatCents(totals.tax)}`,
  ).toBe(formatCents(totals.itemTotal + totals.tax));

  await checkoutOverviewPage.finish();
  await checkoutCompletePage.expectOrderConfirmed();
});
