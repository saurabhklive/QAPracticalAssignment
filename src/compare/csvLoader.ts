import { readFileSync } from 'node:fs';

export type CsvRow = Record<string, string>;

/**
 * Splits CSV text into rows of cells. Handles quoted fields, commas and line
 * breaks inside quotes, doubled quotes (""), and both LF and CRLF line endings.
 */
function splitIntoCells(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      endCell();
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else {
      cell += ch;
    }
  }
  if (inQuotes) throw new Error('CSV has a quoted field that is never closed');
  if (cell !== '' || row.length > 0) endRow();

  // Blank lines (for example a trailing newline) are not records.
  return rows.filter((cells) => !(cells.length === 1 && cells[0].trim() === ''));
}

/** Parses CSV text whose first line is the header into one object per data row. */
export function parseCsv(text: string): CsvRow[] {
  const [header, ...dataRows] = splitIntoCells(text.replace(/^\uFEFF/, ''));
  if (!header) throw new Error('CSV is empty: a header row is required');

  const columns = header.map((name) => name.trim());
  const duplicate = columns.find((name, i) => columns.indexOf(name) !== i);
  if (duplicate !== undefined) throw new Error(`CSV header repeats the column "${duplicate}"`);

  return dataRows.map((cells, i) => {
    if (cells.length !== columns.length) {
      // +2: one for the header line, one because line numbers start at 1.
      throw new Error(`CSV line ${i + 2} has ${cells.length} fields; the header has ${columns.length}`);
    }
    return Object.fromEntries(columns.map((name, j) => [name, cells[j]]));
  });
}

/** Reads a UTF-8 CSV file into one object per data row. Values are kept as text. */
export function loadCsv(filePath: string): CsvRow[] {
  return parseCsv(readFileSync(filePath, 'utf8'));
}
