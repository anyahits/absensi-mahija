/**
 * One-time bootstrap:
 *  1. Ensure every required sheet tab exists.
 *  2. Write header rows.
 *  3. Seed a default office, settings, an admin, and two sample employees.
 *
 * Safe to re-run: existing tabs/headers are left intact; seed rows are only
 * added when the sheet has no data rows yet.
 *
 * Usage:  npm run bootstrap
 */
import { getSheetsClient, SPREADSHEET_ID } from '../src/config/googleClient.js';
import { SHEETS, HEADERS, SETTING_KEYS, ROLES, EMPLOYEE_STATUS } from '../src/config/sheetsSchema.js';
import { env } from '../src/config/env.js';
import { hashPassword } from '../src/utils/security.js';
import { nowIso } from '../src/utils/time.js';
import { v4 as uuid } from 'uuid';

async function ensureSheets(sheets) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const existing = new Set(meta.data.sheets.map((s) => s.properties.title));

  const toCreate = Object.values(SHEETS).filter((name) => !existing.has(name));
  if (toCreate.length) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        requests: toCreate.map((title) => ({ addSheet: { properties: { title } } })),
      },
    });
    console.log(`Created tabs: ${toCreate.join(', ')}`);
  }

  // Write headers (row 1) for each sheet.
  for (const [name, headers] of Object.entries(HEADERS)) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${name}!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: [headers] },
    });
  }
  console.log('Headers written.');
}

async function hasDataRows(sheets, sheetName) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A2:A2`,
  });
  return (res.data.values || []).length > 0;
}

async function append(sheets, sheetName, rows) {
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: rows },
  });
}

function row(sheetName, obj) {
  return HEADERS[sheetName].map((k) => (obj[k] === undefined || obj[k] === null ? '' : String(obj[k])));
}

async function seed(sheets) {
  const now = nowIso();

  // ── Office ──
  let officeId;
  if (!(await hasDataRows(sheets, SHEETS.OFFICES))) {
    officeId = uuid();
    await append(sheets, SHEETS.OFFICES, [
      row(SHEETS.OFFICES, {
        office_id: officeId,
        office_name: 'Kantor Pusat Mahija',
        // Example coordinates: Jakarta (Monas). Update via admin UI.
        latitude: '-6.175392',
        longitude: '106.827153',
        radius_meter: String(env.defaults.radiusMeter),
        timezone: env.defaults.timezone,
        created_at: now,
        updated_at: now,
      }),
    ]);
    console.log(`Seeded default office (${officeId}).`);
  } else {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${SHEETS.OFFICES}!A2:A2`,
    });
    officeId = res.data.values?.[0]?.[0];
  }

  // ── Settings ──
  if (!(await hasDataRows(sheets, SHEETS.SETTINGS))) {
    const s = [
      [SETTING_KEYS.WORK_START, env.defaults.workStart, 'Jam mulai kerja (HH:mm)'],
      [SETTING_KEYS.WORK_END, env.defaults.workEnd, 'Jam pulang (HH:mm)'],
      [SETTING_KEYS.LATE_TOLERANCE_MINUTES, String(env.defaults.lateToleranceMinutes), 'Toleransi terlambat (menit)'],
      [SETTING_KEYS.MAX_GPS_ACCURACY_METER, String(env.defaults.maxAccuracyMeter), 'Akurasi GPS maksimal (meter)'],
      [SETTING_KEYS.DEFAULT_TIMEZONE, env.defaults.timezone, 'Timezone default'],
    ];
    await append(
      sheets,
      SHEETS.SETTINGS,
      s.map(([k, v, d]) => row(SHEETS.SETTINGS, { setting_key: k, setting_value: v, description: d, updated_at: now })),
    );
    console.log('Seeded default settings.');
  }

  // ── Employees (admin + 2 samples) ──
  if (!(await hasDataRows(sheets, SHEETS.EMPLOYEES))) {
    const adminHash = await hashPassword(env.seed.adminPassword);
    const empHash = await hashPassword(env.seed.employeePassword);
    const people = [
      {
        name: 'Administrator',
        email: env.seed.adminEmail,
        phone: '08123456789',
        password_hash: adminHash,
        role: ROLES.ADMIN,
      },
      {
        name: 'Budi Santoso',
        email: 'budi@mahija.test',
        phone: '08111111111',
        password_hash: empHash,
        role: ROLES.EMPLOYEE,
      },
      {
        name: 'Siti Aminah',
        email: 'siti@mahija.test',
        phone: '08222222222',
        password_hash: empHash,
        role: ROLES.EMPLOYEE,
      },
    ];
    await append(
      sheets,
      SHEETS.EMPLOYEES,
      people.map((p) =>
        row(SHEETS.EMPLOYEES, {
          employee_id: uuid(),
          name: p.name,
          email: p.email,
          phone: p.phone,
          password_hash: p.password_hash,
          role: p.role,
          status: EMPLOYEE_STATUS.ACTIVE,
          office_id: officeId,
          created_at: now,
          updated_at: now,
        }),
      ),
    );
    console.log('Seeded employees:');
    console.log(`  ADMIN    -> ${env.seed.adminEmail} / ${env.seed.adminPassword}`);
    console.log(`  EMPLOYEE -> budi@mahija.test / ${env.seed.employeePassword}`);
    console.log(`  EMPLOYEE -> siti@mahija.test / ${env.seed.employeePassword}`);
  }
}

async function main() {
  const sheets = await getSheetsClient();
  console.log(`Bootstrapping spreadsheet ${SPREADSHEET_ID} ...`);
  await ensureSheets(sheets);
  await seed(sheets);
  console.log('\n✅ Bootstrap complete.');
}

main().catch((err) => {
  console.error('\n❌ Bootstrap failed:', err.message);
  process.exit(1);
});
