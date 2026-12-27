/**
 * Usage: npm run compare -- [expected.csv] [actual.csv] [keyColumn] [--json]
 * Defaults to the sample files in data/ and the key column policy_id.
 */
import { compareRecords } from './compareRecords';
import { loadCsv } from './csvLoader';
import { formatReport } from './formatReport';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const [expectedPath = 'data/expected.csv', actualPath = 'data/actual.csv', key = 'policy_id'] =
  args.filter((arg) => arg !== '--json');

try {
  const result = compareRecords(loadCsv(expectedPath), loadCsv(actualPath), key);
  console.log(asJson ? JSON.stringify(result, null, 2) : formatReport(result));
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
