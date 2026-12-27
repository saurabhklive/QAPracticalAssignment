import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CheckoutCompletePage extends BasePage {
  protected readonly path = '/checkout-complete.html';
  protected readonly pageTitle = 'Checkout: Complete!';

  readonly completeHeader: Locator;

  constructor(page: Page) {
    super(page);
    this.completeHeader = page.getByTestId('complete-header');
  }

  async expectOrderConfirmed(): Promise<void> {
    await this.expectLoaded();
    await expect(this.completeHeader).toHaveText('Thank you for your order!');
  }
}
