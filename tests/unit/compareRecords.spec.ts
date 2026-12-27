import { expect, test } from '@playwright/test';
import {
  compareRecords,
  DuplicateKeyError,
  valuesEqual,
  type DataRecord,
  type FieldValue,
} from '../../src/compare/compareRecords';
import { loadCsv } from '../../src/compare/csvLoader';
import { formatReport } from '../../src/compare/formatReport';

const policy = (id: string, premium: string, status = 'Active'): DataRecord => ({
  policy_id: id,
  holder: 'Asha Mehta',
  premium,
  status,
});

test.describe('compareRecords on the sample CSV files', () => {
  test('reports exactly the real differences', () => {
    const result = compareRecords(loadCsv('data/expected.csv'), loadCsv('data/actual.csv'), 'policy_id');

    expect(result).toEqual({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [
        { key: 'P1003', field: 'premium', expected: '980.00', actual: '890.00' },
        { key: 'P1005', field: 'status', expected: 'Active', actual: 'Cancelled' },
      ],
    });
  });
});

test.describe('compareRecords rules', () => {
  test('row order does not matter', () => {
    const rows = [policy('P1', '10'), policy('P2', '20'), policy('P3', '30')];
    const result = compareRecords(rows, [...rows].reverse(), 'policy_id');
    expect(result).toEqual({ missing: [], unexpected: [], mismatched: [] });
  });

  test('text ignores leading/trailing spaces and letter case', () => {
    const result = compareRecords(
      [{ id: 'A', name: 'Ravi Kumar' }],
      [{ id: 'A', name: '  RAVI kumar ' }],
      'id',
    );
    expect(result.mismatched).toEqual([]);
  });

  test('inner spaces still count as a difference', () => {
    const result = compareRecords([{ id: 'A', name: 'Ravi Kumar' }], [{ id: 'A', name: 'Ravi  Kumar' }], 'id');
    expect(result.mismatched).toHaveLength(1);
  });

  test('numbers are compared as numbers, whether given as text or numbers', () => {
    const result = compareRecords(
      [{ id: 'A', premium: '1500.00', rate: 0.5, fee: '-3' }],
      [{ id: 'A', premium: 1500, rate: '.50', fee: ' -3.0 ' }],
      'id',
    );
    expect(result.mismatched).toEqual([]);
  });

  test('a different number is reported with both original values', () => {
    const result = compareRecords([policy('P1', '980.00')], [policy('P1', '890.00')], 'policy_id');
    expect(result.mismatched).toEqual([{ key: 'P1', field: 'premium', expected: '980.00', actual: '890.00' }]);
  });

  test('a field present in only one row is a mismatch', () => {
    const result = compareRecords([{ id: 'A', note: 'x' }], [{ id: 'A' }], 'id');
    expect(result.mismatched).toEqual([{ key: 'A', field: 'note', expected: 'x', actual: undefined }]);
  });

  test('several differing fields on one key are each reported', () => {
    const result = compareRecords([policy('P1', '1', 'Active')], [policy('P1', '2', 'Lapsed')], 'policy_id');
    expect(result.mismatched.map((m) => m.field)).toEqual(['premium', 'status']);
  });

  test('keys are trimmed before matching', () => {
    const result = compareRecords([policy(' P1 ', '1')], [policy('P1', '1')], 'policy_id');
    expect(result).toEqual({ missing: [], unexpected: [], mismatched: [] });
  });

  test('empty inputs give an empty result', () => {
    expect(compareRecords([], [], 'id')).toEqual({ missing: [], unexpected: [], mismatched: [] });
  });

  test('all rows missing or all rows unexpected', () => {
    const rows = [policy('P1', '1'), policy('P2', '2')];
    expect(compareRecords(rows, [], 'policy_id').missing).toEqual(['P1', 'P2']);
    expect(compareRecords([], rows, 'policy_id').unexpected).toEqual(['P1', 'P2']);
  });
});

test.describe('compareRecords errors', () => {
  test('a duplicate key in expected raises an error naming the key', () => {
    const call = () => compareRecords([policy('P1', '1'), policy('P1', '2')], [], 'policy_id');
    expect(call).toThrow(DuplicateKeyError);
    expect(call).toThrow('Duplicate key "P1" in expected records');
  });

  test('a duplicate key in actual raises an error naming the key', () => {
    expect(() => compareRecords([], [policy('P7', '1'), policy(' P7', '1')], 'policy_id')).toThrow(
      'Duplicate key "P7" in actual records',
    );
  });

  test('a row without a key value raises an error', () => {
    expect(() => compareRecords([{ holder: 'No Id' }], [], 'policy_id')).toThrow(
      'Row 1 of expected records has no value in key column "policy_id"',
    );
  });
});

test.describe('valuesEqual', () => {
  const cases: [FieldValue, FieldValue, boolean][] = [
    ['1500', '1500.00', true],
    ['2200.5', '2200.50', true],
    ['980.00', '890.00', false],
    ['Active', ' active ', true],
    ['Active', 'Cancelled', false],
    ['1,500', '1500', false], // thousands separators are text, not numbers
    ['', '', true],
    ['', '0', false],
    [undefined, null, true],
    [undefined, '', false],
  ];
  for (const [a, b, equal] of cases) {
    test(`${JSON.stringify(a)} vs ${JSON.stringify(b)} -> ${equal}`, () => {
      expect(valuesEqual(a, b)).toBe(equal);
    });
  }
});

test.describe('formatReport', () => {
  test('lists each kind of difference', () => {
    const report = formatReport({
      missing: ['P1004'],
      unexpected: ['P1006'],
      mismatched: [{ key: 'P1003', field: 'premium', expected: '980.00', actual: '890.00' }],
    });
    expect(report).toContain('P1004');
    expect(report).toContain('P1006');
    expect(report).toContain('P1003  premium: expected "980.00", actual "890.00"');
    expect(report).toContain('Result: 3 difference(s)');
  });

  test('says when there are no differences', () => {
    expect(formatReport({ missing: [], unexpected: [], mismatched: [] })).toContain('Result: no differences');
  });
});
