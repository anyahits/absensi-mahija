import { v4 as uuid } from 'uuid';
import { SheetTable } from './sheetsRepo.js';
import { SHEETS, ATTENDANCE_STATUS } from '../config/sheetsSchema.js';
import { getSettings } from './settingsService.js';
import * as officeService from './officeService.js';
import { validateLocation } from '../utils/geo.js';
import {
  localDate,
  localTimestamp,
  nowIso,
  evaluateCheckInLate,
  evaluateEarlyLeave,
  minutesBetween,
  DateTime,
} from '../utils/time.js';
import { httpError } from '../utils/http.js';

const table = new SheetTable(SHEETS.ATTENDANCE);

/** Numeric-coerce stored string fields for clean JSON output. */
function normalize(row) {
  if (!row) return null;
  const numFields = [
    'check_in_latitude',
    'check_in_longitude',
    'check_in_distance_meter',
    'check_in_accuracy_meter',
    'check_out_latitude',
    'check_out_longitude',
    'check_out_distance_meter',
    'check_out_accuracy_meter',
    'work_duration_minutes',
  ];
  const out = { ...row };
  for (const f of numFields) {
    out[f] = row[f] === '' || row[f] === undefined ? null : Number(row[f]);
  }
  return out;
}

async function resolveOffice(employee) {
  const office = employee.office_id
    ? await officeService.findById(employee.office_id)
    : await officeService.getDefaultOffice();
  if (!office) {
    throw httpError.unprocessable(
      'Belum ada kantor yang dikonfigurasi. Hubungi admin untuk mengatur lokasi kantor.',
    );
  }
  return office;
}

export async function findTodayRecord(employeeId, timezone) {
  const today = localDate(timezone);
  return table.findOne(
    (r) => r.employee_id === employeeId && r.local_date === today,
  );
}

/** Today's attendance for an employee (normalized), or null. */
export async function getToday(employee) {
  const settings = await getSettings();
  const office = employee.office_id
    ? await officeService.findById(employee.office_id)
    : await officeService.getDefaultOffice();
  const timezone = office?.timezone || settings.timezone;
  const record = await findTodayRecord(employee.employee_id, timezone);
  return normalize(record);
}

/** Personal attendance history, newest first, optional date range. */
export async function getHistory(employeeId, { from, to, limit = 60 } = {}) {
  let rows = await table.findMany((r) => r.employee_id === employeeId);
  if (from) rows = rows.filter((r) => r.local_date >= from);
  if (to) rows = rows.filter((r) => r.local_date <= to);
  return rows
    .sort((a, b) => (a.local_date < b.local_date ? 1 : -1))
    .slice(0, limit)
    .map(normalize);
}

export async function checkIn({ employee, lat, lon, accuracy }) {
  const settings = await getSettings();
  const office = await resolveOffice(employee);
  const timezone = office.timezone || settings.timezone;

  // Rule: only one check-in per day.
  const existing = await findTodayRecord(employee.employee_id, timezone);
  if (existing) {
    throw httpError.conflict('Anda sudah melakukan check-in hari ini.', 'ALREADY_CHECKED_IN');
  }

  // Backend-enforced location validation.
  const check = validateLocation({
    lat,
    lon,
    accuracy,
    officeLat: office.latitude,
    officeLon: office.longitude,
    radiusMeter: office.radius_meter,
    maxAccuracyMeter: settings.maxAccuracyMeter,
  });
  if (!check.ok) {
    throw httpError.unprocessable(check.reason, 'LOCATION_INVALID');
  }

  const checkInIso = localTimestamp(timezone);
  const checkInDt = DateTime.fromISO(checkInIso).setZone(timezone);
  const isLate = evaluateCheckInLate({
    checkInDt,
    workStart: settings.workStart,
    lateToleranceMinutes: settings.lateToleranceMinutes,
  });

  // After check-in (no check-out yet) the day status is "Belum Check-out".
  // Lateness is preserved in notes and surfaces in final status on check-out.
  const now = nowIso();
  const record = {
    attendance_id: uuid(),
    employee_id: employee.employee_id,
    employee_name: employee.name,
    office_id: office.office_id,
    local_date: localDate(timezone),
    check_in_time: checkInIso,
    check_in_latitude: String(lat),
    check_in_longitude: String(lon),
    check_in_distance_meter: String(check.distance),
    check_in_accuracy_meter: String(accuracy),
    check_out_time: '',
    check_out_latitude: '',
    check_out_longitude: '',
    check_out_distance_meter: '',
    check_out_accuracy_meter: '',
    work_duration_minutes: '',
    status: isLate ? ATTENDANCE_STATUS.LATE : ATTENDANCE_STATUS.NOT_CHECKED_OUT,
    notes: isLate ? 'Check-in melewati toleransi keterlambatan.' : '',
    created_at: now,
    updated_at: now,
  };
  await table.insert(record);
  return { record: normalize(record), late: isLate, distance: check.distance };
}

export async function checkOut({ employee, lat, lon, accuracy }) {
  const settings = await getSettings();
  const office = await resolveOffice(employee);
  const timezone = office.timezone || settings.timezone;

  const existing = await findTodayRecord(employee.employee_id, timezone);

  // Rule: cannot check out without a check-in.
  if (!existing) {
    throw httpError.conflict(
      'Anda belum check-in hari ini, tidak bisa check-out.',
      'NOT_CHECKED_IN',
    );
  }
  // Rule: cannot check out twice.
  if (existing.check_out_time) {
    throw httpError.conflict('Anda sudah melakukan check-out hari ini.', 'ALREADY_CHECKED_OUT');
  }

  const check = validateLocation({
    lat,
    lon,
    accuracy,
    officeLat: office.latitude,
    officeLon: office.longitude,
    radiusMeter: office.radius_meter,
    maxAccuracyMeter: settings.maxAccuracyMeter,
  });
  if (!check.ok) {
    throw httpError.unprocessable(check.reason, 'LOCATION_INVALID');
  }

  const checkOutIso = localTimestamp(timezone);
  const checkOutDt = DateTime.fromISO(checkOutIso).setZone(timezone);
  const earlyLeave = evaluateEarlyLeave({ checkOutDt, workEnd: settings.workEnd });
  const wasLate = existing.status === ATTENDANCE_STATUS.LATE;

  // Final status precedence: Late > Early-leave > Present.
  let finalStatus = ATTENDANCE_STATUS.PRESENT;
  if (wasLate) finalStatus = ATTENDANCE_STATUS.LATE;
  else if (earlyLeave) finalStatus = ATTENDANCE_STATUS.EARLY_LEAVE;

  const noteParts = [];
  if (existing.notes) noteParts.push(existing.notes);
  if (earlyLeave) noteParts.push('Check-out sebelum jam pulang.');

  const duration = minutesBetween(existing.check_in_time, checkOutIso);

  const merged = await table.updateRow(existing, {
    check_out_time: checkOutIso,
    check_out_latitude: String(lat),
    check_out_longitude: String(lon),
    check_out_distance_meter: String(check.distance),
    check_out_accuracy_meter: String(accuracy),
    work_duration_minutes: String(duration),
    status: finalStatus,
    notes: noteParts.join(' '),
    updated_at: nowIso(),
  });
  return { record: normalize(merged), distance: check.distance };
}

// ── Admin queries ────────────────────────────────────────────────

export async function listAll({ from, to, employeeId, officeId, status } = {}) {
  let rows = await table.findAll();
  if (from) rows = rows.filter((r) => r.local_date >= from);
  if (to) rows = rows.filter((r) => r.local_date <= to);
  if (employeeId) rows = rows.filter((r) => r.employee_id === employeeId);
  if (officeId) rows = rows.filter((r) => r.office_id === officeId);
  if (status) rows = rows.filter((r) => r.status === status);
  return rows
    .sort((a, b) =>
      a.local_date === b.local_date
        ? a.employee_name.localeCompare(b.employee_name)
        : a.local_date < b.local_date
          ? 1
          : -1,
    )
    .map(normalize);
}

export async function findById(attendanceId) {
  const row = await table.findOne((r) => r.attendance_id === attendanceId);
  return row; // raw (keeps _row) for correction; caller normalizes for output
}

/**
 * Admin manual correction. Accepts a whitelist of editable fields and
 * recomputes work_duration when both timestamps are present.
 */
export async function applyCorrection(attendanceId, patch) {
  const existing = await table.findOne((r) => r.attendance_id === attendanceId);
  if (!existing) return null;

  const editable = [
    'check_in_time',
    'check_out_time',
    'status',
    'notes',
    'check_in_latitude',
    'check_in_longitude',
    'check_out_latitude',
    'check_out_longitude',
  ];
  const next = { updated_at: nowIso() };
  for (const key of editable) {
    if (patch[key] !== undefined) next[key] = String(patch[key]);
  }

  const checkIn = next.check_in_time ?? existing.check_in_time;
  const checkOut = next.check_out_time ?? existing.check_out_time;
  if (checkIn && checkOut) {
    next.work_duration_minutes = String(minutesBetween(checkIn, checkOut));
  }

  const merged = await table.updateRow(existing, next);
  return { before: normalize(existing), after: normalize(merged) };
}
