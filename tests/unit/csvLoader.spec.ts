import { expect, test } from '@playwright/test';
import { loadCsv, parseCsv } from '../../src/compare/csvLoader';

test.describe('parseCsv', () => {
  test('maps each data line to an object keyed by the header', () => {
    expect(parseCsv('id,name\nA,Asha\nB,Ravi\n')).toEqual([
      { id: 'A', name: 'Asha' },
      { id: 'B', name: 'Ravi' },
    ]);
  });

  test('keeps values as text, including spaces and trailing zeros', () => {
    expect(parseCsv('id,premium\nA, 1500.00 ')).toEqual([{ id: 'A', premium: ' 1500.00 ' }]);
  });

  test('handles quoted fields with commas, quotes and line breaks', () => {
    expect(parseCsv('id,note\nA,"Mehta, Asha"\nB,"say ""hi"""\nC,"two\nlines"')).toEqual([
      { id: 'A', note: 'Mehta, Asha' },
      { id: 'B', note: 'say "hi"' },
      { id: 'C', note: 'two\nlines' },
    ]);
  });

  test('handles CRLF line endings, a BOM and blank lines', () => {
    expect(parseCsv('\uFEFFid,name\r\nA,Asha\r\n\r\nB,Ravi\r\n')).toEqual([
      { id: 'A', name: 'Asha' },
      { id: 'B', name: 'Ravi' },
    ]);
  });

  test('a header with no data rows gives an empty list', () => {
    expect(parseCsv('id,name\n')).toEqual([]);
  });

  test('rejects a line with the wrong number of fields', () => {
    expect(() => parseCsv('id,name\nA,Asha,extra')).toThrow('CSV line 2 has 3 fields; the header has 2');
  });

  test('rejects empty input, repeated columns and unclosed quotes', () => {
    expect(() => parseCsv('')).toThrow('CSV is empty');
    expect(() => parseCsv('id,id\n1,2')).toThrow('repeats the column "id"');
    expect(() => parseCsv('id\n"open')).toThrow('never closed');
  });
});

test('loadCsv reads the sample file', () => {
  const rows = loadCsv('data/expected.csv');
  expect(rows).toHaveLength(5);
  expect(rows[0]).toEqual({ policy_id: 'P1001', holder: 'Asha Mehta', premium: '1500.00', status: 'Active' });
});
