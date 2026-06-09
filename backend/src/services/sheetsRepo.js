import { getSheetsClient, SPREADSHEET_ID } from '../config/googleClient.js';
import { HEADERS } from '../config/sheetsSchema.js';

/**
 * Generic repository over a single Google Sheet tab.
 *
 * Each sheet is treated as a table whose first row is the header.
 * Rows are mapped to plain objects keyed by the column names defined in
 * sheetsSchema. A synthetic `_row` property holds the 1-based sheet row
 * number so we can target updates precisely.
 *
 * Concurrency note: a 5-15 person office generates very low write volume,
 * so we keep this simple (read-modify-write). The attendance service adds
 * an application-level guard (one row per employee/day) on top.
 */

function columnLetter(index) {
  // 0 -> A, 25 -> Z, 26 -> AA ...
  let n = index + 1;
  let letter = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function rowToObject(headers, row, rowNumber) {
  const obj = { _row: rowNumber };
  headers.forEach((key, i) => {
    obj[key] = row[i] ?? '';
  });
  return obj;
}

function objectToRow(headers, obj) {
  return headers.map((key) => {
    const value = obj[key];
    if (value === undefined || value === null) return '';
    return typeof value === 'string' ? value : String(value);
  });
}

export class SheetTable {
  constructor(sheetName) {
    this.sheetName = sheetName;
    this.headers = HEADERS[sheetName];
    if (!this.headers) {
      throw new Error(`No header schema defined for sheet "${sheetName}"`);
    }
  }

  get lastColumn() {
    return columnLetter(this.headers.length - 1);
  }

  /** Read every data row as an object (excludes header row). */
  async findAll() {
    const sheets = await getSheetsClient();
    const range = `${this.sheetName}!A2:${this.lastColumn}`;
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range,
    });
    const rows = res.data.values || [];
    return rows.map((row, i) => rowToObject(this.headers, row, i + 2));
  }

  /** Return the first row matching predicate, or null. */
  async findOne(predicate) {
    const all = await this.findAll();
    return all.find(predicate) || null;
  }

  /** Return all rows matching predicate. */
  async findMany(predicate) {
    const all = await this.findAll();
    return all.filter(predicate);
  }

  /** Append a new row built from an object. Returns the object. */
  async insert(obj) {
    const sheets = await getSheetsClient();
    const values = [objectToRow(this.headers, obj)];
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${this.sheetName}!A1`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values },
    });
    return obj;
  }

  /**
   * Overwrite a row identified by `_row`. Merges `patch` over the existing
   * object so callers can pass partial updates.
   */
  async updateRow(existing, patch) {
    if (!existing._row) throw new Error('updateRow requires an object with _row');
    const merged = { ...existing, ...patch };
    const sheets = await getSheetsClient();
    const range = `${this.sheetName}!A${existing._row}:${this.lastColumn}${existing._row}`;
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'RAW',
      requestBody: { values: [objectToRow(this.headers, merged)] },
    });
    return merged;
  }
}
