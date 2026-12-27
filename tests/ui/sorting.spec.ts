import { USERS } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/test';
import { SortOrder } from '../../src/pages/InventoryPage';

const ascending = (values: readonly number[]): number[] => [...values].sort((a, b) => a - b);

test('sorting by price, low to high, lists the prices in ascending order', async ({
  loginAs,
  inventoryPage,
}) => {
  await loginAs(USERS.standard);
  await inventoryPage.expectLoaded();
  const pricesBeforeSort = await inventoryPage.getPricesInCents();

  await inventoryPage.sortBy(SortOrder.priceLowToHigh);

  // The expected order comes from the prices on the page, not from a hard-coded list.
  // expect.poll re-reads the page until the list has re-rendered (or the timeout ends).
  await expect
    .poll(() => inventoryPage.getPricesInCents(), {
      message: 'product prices (in cents) should be in ascending order after sorting',
    })
    .toEqual(ascending(pricesBeforeSort));
});
