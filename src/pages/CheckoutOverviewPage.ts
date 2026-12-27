import { expect, type Locator, type Page } from '@playwright/test';
import { parseMoneyToCents } from '../utils/money';
import { BasePage } from './BasePage';

/** The three amounts on the overview page, in cents. */
export interface OrderTotals {
  itemTotal: number;
  tax: number;
  total: number;
}

/** Checkout step two: "Overview", with the price breakdown. */
export class CheckoutOverviewPage extends BasePage {
  protected readonly path = '/checkout-step-two.html';
  protected readonly pageTitle = 'Checkout: Overview';

  readonly itemNames: Locator;
  readonly itemTotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    super(page);
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemTotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  /** Reads the item total, tax and total exactly as the page shows them. */
  async getTotals(): Promise<OrderTotals> {
    await expect(this.totalLabel).toBeVisible();
    const [itemTotal, tax, total] = await Promise.all(
      [this.itemTotalLabel, this.taxLabel, this.totalLabel].map(async (label) =>
        parseMoneyToCents((await label.textContent()) ?? ''),
      ),
    );
    return { itemTotal, tax, total };
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
