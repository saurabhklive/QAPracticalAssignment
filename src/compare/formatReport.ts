import type { ComparisonResult, FieldValue } from './compareRecords';

const show = (value: FieldValue): string =>
  value === null || value === undefined ? '(no value)' : JSON.stringify(value);

/** Turns a comparison result into a readable plain-text report. */
export function formatReport(result: ComparisonResult): string {
  const { missing, unexpected, mismatched } = result;
  const lines = [
    `Missing (in expected, not in actual):    ${missing.length ? missing.join(', ') : 'none'}`,
    `Unexpected (in actual, not in expected): ${unexpected.length ? unexpected.join(', ') : 'none'}`,
    `Mismatched fields:                       ${mismatched.length ? '' : 'none'}`.trimEnd(),
    ...mismatched.map(
      (m) => `  ${m.key}  ${m.field}: expected ${show(m.expected)}, actual ${show(m.actual)}`,
    ),
  ];
  const total = missing.length + unexpected.length + mismatched.length;
  lines.push('', total === 0 ? 'Result: no differences' : `Result: ${total} difference(s)`);
  return lines.join('\n');
}
