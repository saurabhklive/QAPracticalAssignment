import { expect, type Locator, type Page } from '@playwright/test';
import { parseMoneyToCents } from '../utils/money';
import { BasePage } from './BasePage';

/** Values of the options in the sort dropdown. */
export const SortOrder = {
  nameAsc: 'az',
  nameDesc: 'za',
  priceLowToHigh: 'lohi',
  priceHighToLow: 'hilo',
} as const;
export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

/** The product list ("Products"), shown after a successful login. */
export class InventoryPage extends BasePage {
  protected readonly path = '/inventory.html';
  protected readonly pageTitle = 'Products';

  readonly sortSelect: Locator;
  readonly items: Locator;
  readonly itemPrices: Locator;

  constructor(page: Page) {
    super(page);
    this.sortSelect = page.getByTestId('product-sort-container');
    this.items = page.getByTestId('inventory-item');
    this.itemPrices = page.getByTestId('inventory-item-price');
  }

  /** The page is shown and at least one product has rendered. */
  override async expectLoaded(options: { timeout?: number } = {}): Promise<void> {
    await super.expectLoaded(options);
    await expect(this.items, 'the product list should not be empty').not.toHaveCount(0, options);
  }

  /** A product card, found by its visible name rather than by its position. */
  item(productName: string): Locator {
    return this.items.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(productName, { exact: true }),
    });
  }

  async sortBy(order: SortOrder): Promise<void> {
    await this.sortSelect.selectOption(order);
    await expect(this.sortSelect).toHaveValue(order);
  }

  /** Every price on the page, in display order, in cents. */
  async getPricesInCents(): Promise<number[]> {
    await expect(this.itemPrices.first()).toBeVisible();
    const texts = await this.itemPrices.allTextContents();
    return texts.map(parseMoneyToCents);
  }

  /** The price shown on one product's card, in cents. */
  async getPriceInCents(productName: string): Promise<number> {
    const text = await this.item(productName).getByTestId('inventory-item-price').textContent();
    return parseMoneyToCents(text ?? '');
  }

  async addToCart(productName: string): Promise<void> {
    const card = this.item(productName);
    await card.getByRole('button', { name: 'Add to cart' }).click();
    // The button turns into "Remove" once the app has added the item.
    await expect(card.getByRole('button', { name: 'Remove' })).toBeVisible();
  }
}
