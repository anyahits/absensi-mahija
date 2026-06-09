import { SheetTable } from './sheetsRepo.js';
import { SHEETS, SETTING_KEYS } from '../config/sheetsSchema.js';
import { env } from '../config/env.js';
import { nowIso } from '../utils/time.js';

const table = new SheetTable(SHEETS.SETTINGS);

// Short-lived cache to avoid hitting Sheets on every attendance call.
let cache = null;
let cacheAt = 0;
const TTL_MS = 30_000;

function applyDefaults(map) {
  return {
    workStart: map[SETTING_KEYS.WORK_START] || env.defaults.workStart,
    workEnd: map[SETTING_KEYS.WORK_END] || env.defaults.workEnd,
    lateToleranceMinutes: Number(
      map[SETTING_KEYS.LATE_TOLERANCE_MINUTES] ?? env.defaults.lateToleranceMinutes,
    ),
    maxAccuracyMeter: Number(
      map[SETTING_KEYS.MAX_GPS_ACCURACY_METER] ?? env.defaults.maxAccuracyMeter,
    ),
    timezone: map[SETTING_KEYS.DEFAULT_TIMEZONE] || env.defaults.timezone,
  };
}

/** Resolved, typed settings with env fallbacks. Cached for TTL. */
export async function getSettings({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache && now - cacheAt < TTL_MS) return cache;

  const rows = await table.findAll();
  const map = {};
  for (const row of rows) map[row.setting_key] = row.setting_value;

  cache = applyDefaults(map);
  cacheAt = now;
  return cache;
}

/** Raw settings rows for the admin UI. */
export async function listSettingsRaw() {
  return table.findAll();
}

export async function upsertSetting(key, value, description) {
  const existing = await table.findOne((r) => r.setting_key === key);
  const updated_at = nowIso();
  if (existing) {
    await table.updateRow(existing, {
      setting_value: String(value),
      description: description ?? existing.description,
      updated_at,
    });
  } else {
    await table.insert({
      setting_key: key,
      setting_value: String(value),
      description: description ?? '',
      updated_at,
    });
  }
  cache = null; // invalidate
}
