import { DateTime } from 'luxon';

/**
 * Timezone-aware time helpers. All "local" dates/times are computed in the
 * office timezone (default Asia/Jakarta) so that "one check-in per day"
 * and late/early rules behave correctly regardless of server location.
 */

export function nowInZone(timezone) {
  return DateTime.now().setZone(timezone);
}

/** ISO timestamp (UTC) for storage in created_at/updated_at. */
export function nowIso() {
  return DateTime.utc().toISO();
}

/** Local calendar date string (YYYY-MM-DD) in the given timezone. */
export function localDate(timezone) {
  return nowInZone(timezone).toISODate();
}

/** Local timestamp with offset, stored for check_in_time/check_out_time. */
export function localTimestamp(timezone) {
  return nowInZone(timezone).toISO();
}

/**
 * Parse a "HH:mm" string into a luxon DateTime anchored to `reference`'s date,
 * in the same zone as `reference`.
 */
function timeOnDate(reference, hhmm) {
  const [hour, minute] = hhmm.split(':').map(Number);
  return reference.set({ hour, minute, second: 0, millisecond: 0 });
}

/**
 * Determine check-in status given the configured work window.
 * @returns 'Terlambat' if past (workStart + tolerance), else null (on time)
 */
export function evaluateCheckInLate({ checkInDt, workStart, lateToleranceMinutes }) {
  const threshold = timeOnDate(checkInDt, workStart).plus({ minutes: lateToleranceMinutes });
  return checkInDt > threshold;
}

/**
 * Determine whether a check-out is "early" (before configured work end).
 */
export function evaluateEarlyLeave({ checkOutDt, workEnd }) {
  const endThreshold = timeOnDate(checkOutDt, workEnd);
  return checkOutDt < endThreshold;
}

/** Whole-minute duration between two ISO timestamps. */
export function minutesBetween(startIso, endIso) {
  const start = DateTime.fromISO(startIso);
  const end = DateTime.fromISO(endIso);
  return Math.max(0, Math.round(end.diff(start, 'minutes').minutes));
}

export { DateTime };
