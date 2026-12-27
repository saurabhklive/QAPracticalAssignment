/**
 * Money is handled in whole cents, so 29.99 + 9.99 is exactly 3998
 * and never 39.980000000000004.
 */
export const toCents = (amount: number): number => Math.round(amount * 100);

export const formatCents = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

/** Reads the amount from texts such as "$29.99" or "Item total: $39.98" and returns it in cents. */
export function parseMoneyToCents(text: string): number {
  const match = /\$\s*(\d+(?:\.\d{1,2})?)/.exec(text);
  if (!match) throw new Error(`No dollar amount found in "${text}"`);
  return toCents(Number(match[1]));
}

export const sum = (values: readonly number[]): number => values.reduce((total, v) => total + v, 0);
