import { expect, type Page } from '@playwright/test';
import { Header } from './components/Header';

/** Behaviour common to every page behind the login. */
export abstract class BasePage {
  /** URL path of the page, relative to the base URL, e.g. "/cart.html". */
  protected abstract readonly path: string;
  /** Text shown in the page's header title, e.g. "Your Cart". */
  protected abstract readonly pageTitle: string;

  readonly header: Header;

  constructor(protected readonly page: Page) {
    this.header = new Header(page);
  }

  /**
   * Waits until this page is shown: the URL matches and the title is rendered.
   * Both checks retry until they pass or the timeout ends; nothing sleeps.
   */
  async expectLoaded(options: { timeout?: number } = {}): Promise<void> {
    await expect(this.page, `expected to be on ${this.path}`).toHaveURL(
      new RegExp(`${this.path.replaceAll('.', '\\.')}$`),
      options,
    );
    await expect(this.header.title, `expected the "${this.pageTitle}" page title`).toHaveText(
      this.pageTitle,
      options,
    );
  }
}
