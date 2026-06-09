import fs from 'node:fs';
import { google } from 'googleapis';
import { env } from './env.js';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

let sheetsClientPromise = null;

/**
 * Resolve service-account credentials from either an inline JSON env var
 * or a key file path. Inline JSON wins when both are present.
 */
function loadCredentials() {
  if (env.google.serviceAccountJson) {
    try {
      return JSON.parse(env.google.serviceAccountJson);
    } catch (err) {
      throw new Error(
        'GOOGLE_SERVICE_ACCOUNT_JSON is set but is not valid JSON: ' + err.message,
      );
    }
  }
  if (env.google.serviceAccountKeyFile && fs.existsSync(env.google.serviceAccountKeyFile)) {
    const raw = fs.readFileSync(env.google.serviceAccountKeyFile, 'utf8');
    return JSON.parse(raw);
  }
  throw new Error(
    'No Google service-account credentials found. Set GOOGLE_SERVICE_ACCOUNT_JSON ' +
      'or provide a valid GOOGLE_SERVICE_ACCOUNT_KEY_FILE path.',
  );
}

/**
 * Returns a memoized, authenticated Google Sheets API client.
 * Credentials never leave the backend.
 */
export async function getSheetsClient() {
  if (!sheetsClientPromise) {
    sheetsClientPromise = (async () => {
      const credentials = loadCredentials();
      const auth = new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
      const authClient = await auth.getClient();
      return google.sheets({ version: 'v4', auth: authClient });
    })().catch((err) => {
      // Reset so a later call can retry after fixing config.
      sheetsClientPromise = null;
      throw err;
    });
  }
  return sheetsClientPromise;
}

export const SPREADSHEET_ID = env.google.spreadsheetId;
