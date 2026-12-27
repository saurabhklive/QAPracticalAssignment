export type FieldValue = string | number | boolean | null | undefined;
export type DataRecord = Readonly<Record<string, FieldValue>>;

export interface FieldMismatch {
  key: string;
  field: string;
  expected: FieldValue;
  actual: FieldValue;
}

export interface ComparisonResult {
  /** Keys in `expected` but not in `actual`, in the order they appear in `expected`. */
  missing: string[];
  /** Keys in `actual` but not in `expected`, in the order they appear in `actual`. */
  unexpected: string[];
  /** One entry per differing field of a key found in both inputs. */
  mismatched: FieldMismatch[];
}

type Side = 'expected' | 'actual';

export class DuplicateKeyError extends Error {
  constructor(
    readonly key: string,
    readonly side: Side,
  ) {
    super(`Duplicate key "${key}" in ${side} records`);
    this.name = 'DuplicateKeyError';
  }
}

/**
 * Compares two lists of records by their key column. Row order does not matter.
 * Returns data only; use formatReport() to turn the result into text.
 */
export function compareRecords(
  expected: readonly DataRecord[],
  actual: readonly DataRecord[],
  key: string,
): ComparisonResult {
  const expectedByKey = indexByKey(expected, key, 'expected');
  const actualByKey = indexByKey(actual, key, 'actual');

  const missing = [...expectedByKey.keys()].filter((k) => !actualByKey.has(k));
  const unexpected = [...actualByKey.keys()].filter((k) => !expectedByKey.has(k));
  const mismatched = [...expectedByKey].flatMap(([k, expectedRow]) => {
    const actualRow = actualByKey.get(k);
    return actualRow ? diffFields(k, expectedRow, actualRow, key) : [];
  });

  return { missing, unexpected, mismatched };
}

/** Maps each key to its row. Rejects rows with no key and keys that appear twice. */
function indexByKey(rows: readonly DataRecord[], key: string, side: Side): Map<string, DataRecord> {
  const index = new Map<string, DataRecord>();
  rows.forEach((row, i) => {
    const raw = row[key];
    const id = raw === null || raw === undefined ? '' : String(raw).trim();
    if (id === '') throw new Error(`Row ${i + 1} of ${side} records has no value in key column "${key}"`);
    if (index.has(id)) throw new DuplicateKeyError(id, side);
    index.set(id, row);
  });
  return index;
}

/** Every non-key field whose values differ, checking fields from both rows. */
function diffFields(key: string, expected: DataRecord, actual: DataRecord, keyColumn: string): FieldMismatch[] {
  const fields = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  fields.delete(keyColumn);
  return [...fields]
    .filter((field) => !valuesEqual(expected[field], actual[field]))
    .map((field) => ({ key, field, expected: expected[field], actual: actual[field] }));
}

const NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/** A number for numeric values such as 1500, "1500.00" or " -2.5 "; null for anything else. */
function asNumber(value: FieldValue): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && NUMBER_PATTERN.test(value.trim())) return Number(value.trim());
  return null;
}

const normaliseText = (value: FieldValue): string => String(value).trim().toLowerCase();

/**
 * Two numeric values are compared as numbers (1500 equals "1500.00").
 * Anything else is compared as text, ignoring outer spaces and letter case.
 * A field missing from a row (null/undefined) equals only another missing field.
 */
export function valuesEqual(expected: FieldValue, actual: FieldValue): boolean {
  const expectedMissing = expected === null || expected === undefined;
  const actualMissing = actual === null || actual === undefined;
  if (expectedMissing || actualMissing) return expectedMissing && actualMissing;

  const expectedNumber = asNumber(expected);
  const actualNumber = asNumber(actual);
  if (expectedNumber !== null && actualNumber !== null) return expectedNumber === actualNumber;

  return normaliseText(expected) === normaliseText(actual);
}
