import { google } from 'googleapis';
import type { CallResult } from './types';

const SHEET_RANGE = 'Sheet1!A:I';

const HEADERS = [
  'Call ID',
  'Timestamp',
  'Prospect Name',
  'Company',
  'Phone',
  'Disposition',
  'Duration (sec)',
  'Recording URL',
  'Summary',
];

function getAuthClient() {
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !privateKey) {
    throw new Error(
      'GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY must be set',
    );
  }
  return new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

export async function ensureHeaders(): Promise<void> {
  const auth = getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth });
  const sheetId = process.env.GOOGLE_SHEET_ID!;

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: 'Sheet1!A1:I1',
  });

  if (!res.data.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: 'Sheet1!A1',
      valueInputOption: 'RAW',
      requestBody: { values: [HEADERS] },
    });
  }
}

export async function appendCallResult(row: CallResult): Promise<void> {
  const auth = getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth });

  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID!,
    range: SHEET_RANGE,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [
        [
          row.call_id,
          row.timestamp,
          row.prospect_name,
          row.company,
          row.phone,
          row.disposition,
          row.duration_sec,
          row.recording_url,
          row.summary,
        ],
      ],
    },
  });
}

export async function fetchCallResults(): Promise<CallResult[]> {
  const auth = getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth });

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID!,
    range: SHEET_RANGE,
  });

  const rows = res.data.values ?? [];
  // Skip header row
  return rows
    .slice(1)
    .filter((r) => r[0])
    .map((r) => ({
      call_id: r[0] ?? '',
      timestamp: r[1] ?? '',
      prospect_name: r[2] ?? '',
      company: r[3] ?? '',
      phone: r[4] ?? '',
      disposition: r[5] ?? 'UNKNOWN',
      duration_sec: Number(r[6]) || 0,
      recording_url: r[7] ?? '',
      summary: r[8] ?? '',
    }))
    .reverse(); // newest first
}
