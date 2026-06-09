import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized, validated access to environment variables.
 * Fail fast at boot if something critical is missing.
 */
function required(key) {
  const value = process.env[key];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key, fallback) {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : value;
}

function num(key, fallback) {
  const value = process.env[key];
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const env = {
  port: num('PORT', 4000),
  nodeEnv: optional('NODE_ENV', 'development'),
  isProd: optional('NODE_ENV', 'development') === 'production',

  corsOrigins: optional('CORS_ORIGINS', '*')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: optional('JWT_EXPIRES_IN', '12h'),
  },

  google: {
    spreadsheetId: required('GOOGLE_SHEETS_SPREADSHEET_ID'),
    serviceAccountJson: optional('GOOGLE_SERVICE_ACCOUNT_JSON', ''),
    serviceAccountKeyFile: optional('GOOGLE_SERVICE_ACCOUNT_KEY_FILE', ''),
  },

  defaults: {
    radiusMeter: num('DEFAULT_OFFICE_RADIUS_METER', 30),
    maxAccuracyMeter: num('DEFAULT_MAX_GPS_ACCURACY_METER', 50),
    timezone: optional('DEFAULT_TIMEZONE', 'Asia/Jakarta'),
    workStart: optional('DEFAULT_WORK_START', '09:00'),
    workEnd: optional('DEFAULT_WORK_END', '17:00'),
    lateToleranceMinutes: num('DEFAULT_LATE_TOLERANCE_MINUTES', 15),
  },

  seed: {
    adminEmail: optional('SEED_ADMIN_EMAIL', 'admin@mahija.test'),
    adminPassword: optional('SEED_ADMIN_PASSWORD', 'Admin#12345'),
    employeePassword: optional('SEED_EMPLOYEE_PASSWORD', 'Employee#12345'),
  },
};
