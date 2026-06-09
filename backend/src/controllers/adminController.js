import { asyncHandler, sendSuccess, httpError } from '../utils/http.js';
import * as employeeService from '../services/employeeService.js';
import * as attendanceService from '../services/attendanceService.js';
import * as officeService from '../services/officeService.js';
import * as settingsService from '../services/settingsService.js';
import { recordAudit, listAuditLogs } from '../services/auditService.js';
import { HEADERS, SHEETS, ATTENDANCE_STATUS, EMPLOYEE_STATUS } from '../config/sheetsSchema.js';
import { localDate } from '../utils/time.js';

// ── Dashboard ────────────────────────────────────────────────────
export const getDashboard = asyncHandler(async (req, res) => {
  const settings = await settingsService.getSettings();
  const today = localDate(settings.timezone);

  const [employees, todayRecords] = await Promise.all([
    employeeService.listAll(),
    attendanceService.listAll({ from: today, to: today }),
  ]);

  const activeEmployees = employees.filter((e) => e.status === EMPLOYEE_STATUS.ACTIVE);

  const counts = {
    present: 0,
    late: 0,
    not_checked_out: 0,
    early_leave: 0,
  };
  for (const r of todayRecords) {
    if (r.status === ATTENDANCE_STATUS.PRESENT) counts.present += 1;
    else if (r.status === ATTENDANCE_STATUS.LATE) counts.late += 1;
    else if (r.status === ATTENDANCE_STATUS.NOT_CHECKED_OUT) counts.not_checked_out += 1;
    else if (r.status === ATTENDANCE_STATUS.EARLY_LEAVE) counts.early_leave += 1;
  }

  const checkedInIds = new Set(todayRecords.map((r) => r.employee_id));
  const absent = activeEmployees.filter((e) => !checkedInIds.has(e.employee_id)).length;

  return sendSuccess(res, {
    date: today,
    timezone: settings.timezone,
    totals: {
      employees: employees.length,
      active_employees: activeEmployees.length,
      checked_in_today: todayRecords.length,
      absent_today: absent,
    },
    today_status: counts,
    recent_today: todayRecords.slice(0, 10),
  });
});

// ── Employees ────────────────────────────────────────────────────
export const listEmployees = asyncHandler(async (_req, res) => {
  const employees = await employeeService.listAll();
  return sendSuccess(res, { employees: employees.map(employeeService.toPublic) });
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await employeeService.findById(req.params.id);
  if (!employee) throw httpError.notFound('Karyawan tidak ditemukan.');
  const history = await attendanceService.getHistory(req.params.id, { limit: 60 });
  return sendSuccess(res, {
    employee: employeeService.toPublic(employee),
    attendance: history,
  });
});

export const createEmployee = asyncHandler(async (req, res) => {
  let created;
  try {
    created = await employeeService.create(req.body);
  } catch (err) {
    if (err.code === 'EMAIL_TAKEN') throw httpError.conflict(err.message, 'EMAIL_TAKEN');
    throw err;
  }
  await recordAudit({
    actor: req.user,
    action: 'CREATE_EMPLOYEE',
    targetType: 'employee',
    targetId: created.employee_id,
    newValue: { name: created.name, email: created.email, role: created.role },
  });
  return sendSuccess(res, { employee: employeeService.toPublic(created) }, 'Karyawan dibuat.', 201);
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const before = await employeeService.findById(req.params.id);
  if (!before) throw httpError.notFound('Karyawan tidak ditemukan.');

  const updated = await employeeService.update(req.params.id, req.body);
  await recordAudit({
    actor: req.user,
    action: 'UPDATE_EMPLOYEE',
    targetType: 'employee',
    targetId: req.params.id,
    oldValue: employeeService.toPublic(before),
    newValue: { ...req.body, password: req.body.password ? '***' : undefined },
  });
  return sendSuccess(res, { employee: employeeService.toPublic(updated) }, 'Karyawan diperbarui.');
});

// ── Attendance ───────────────────────────────────────────────────
export const listAttendance = asyncHandler(async (req, res) => {
  const { from, to, employee_id, office_id, status } = req.query;
  const records = await attendanceService.listAll({
    from,
    to,
    employeeId: employee_id,
    officeId: office_id,
    status,
  });
  return sendSuccess(res, { attendance: records });
});

export const correctAttendance = asyncHandler(async (req, res) => {
  const { reason, ...patch } = req.body;
  const result = await attendanceService.applyCorrection(req.params.id, patch);
  if (!result) throw httpError.notFound('Data absensi tidak ditemukan.');

  await recordAudit({
    actor: req.user,
    action: 'CORRECT_ATTENDANCE',
    targetType: 'attendance',
    targetId: req.params.id,
    oldValue: result.before,
    newValue: result.after,
    notes: reason,
  });
  return sendSuccess(res, { attendance: result.after }, 'Koreksi absensi tersimpan.');
});

// ── Offices ──────────────────────────────────────────────────────
export const listOffices = asyncHandler(async (_req, res) => {
  const offices = await officeService.listAll();
  return sendSuccess(res, { offices });
});

export const updateOffice = asyncHandler(async (req, res) => {
  const result = await officeService.update(req.params.id, req.body);
  if (!result) throw httpError.notFound('Kantor tidak ditemukan.');
  await recordAudit({
    actor: req.user,
    action: 'UPDATE_OFFICE',
    targetType: 'office',
    targetId: req.params.id,
    oldValue: result.existing,
    newValue: result.updated,
  });
  return sendSuccess(res, { office: result.updated }, 'Lokasi kantor diperbarui.');
});

// ── Audit logs ───────────────────────────────────────────────────
export const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 200;
  const logs = await listAuditLogs({ limit });
  return sendSuccess(res, { logs });
});

// ── Export (CSV) ─────────────────────────────────────────────────
function csvCell(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export const exportAttendance = asyncHandler(async (req, res) => {
  const { from, to, employee_id, office_id, status } = req.query;
  const records = await attendanceService.listAll({
    from,
    to,
    employeeId: employee_id,
    officeId: office_id,
    status,
  });

  const columns = HEADERS[SHEETS.ATTENDANCE];
  const header = columns.join(',');
  const lines = records.map((r) => columns.map((c) => csvCell(r[c])).join(','));
  const csv = [header, ...lines].join('\r\n');

  const filename = `attendance_${from || 'all'}_${to || 'all'}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  // BOM so Excel reads UTF-8 correctly.
  res.send('﻿' + csv);
});
