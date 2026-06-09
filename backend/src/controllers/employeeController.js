import { asyncHandler, sendSuccess } from '../utils/http.js';
import * as employeeService from '../services/employeeService.js';
import * as attendanceService from '../services/attendanceService.js';
import { recordAudit } from '../services/auditService.js';

export const getProfile = asyncHandler(async (req, res) => {
  const employee = await employeeService.findById(req.user.employee_id);
  return sendSuccess(res, employeeService.toPublic(employee));
});

export const getToday = asyncHandler(async (req, res) => {
  const record = await attendanceService.getToday(req.employee);
  return sendSuccess(res, { attendance: record });
});

export const getHistory = asyncHandler(async (req, res) => {
  const { from, to, limit } = req.query;
  const history = await attendanceService.getHistory(req.user.employee_id, {
    from,
    to,
    limit,
  });
  return sendSuccess(res, { history });
});

export const checkIn = asyncHandler(async (req, res) => {
  const { latitude, longitude, gps_accuracy } = req.body;
  const result = await attendanceService.checkIn({
    employee: req.employee,
    lat: latitude,
    lon: longitude,
    accuracy: gps_accuracy,
  });
  await recordAudit({
    actor: req.user,
    action: 'CHECK_IN',
    targetType: 'attendance',
    targetId: result.record.attendance_id,
    newValue: { time: result.record.check_in_time, distance: result.distance },
    notes: result.late ? 'Terlambat' : '',
  });
  return sendSuccess(
    res,
    { attendance: result.record },
    result.late ? 'Check-in berhasil (Terlambat).' : 'Check-in berhasil.',
    201,
  );
});

export const checkOut = asyncHandler(async (req, res) => {
  const { latitude, longitude, gps_accuracy } = req.body;
  const result = await attendanceService.checkOut({
    employee: req.employee,
    lat: latitude,
    lon: longitude,
    accuracy: gps_accuracy,
  });
  await recordAudit({
    actor: req.user,
    action: 'CHECK_OUT',
    targetType: 'attendance',
    targetId: result.record.attendance_id,
    newValue: {
      time: result.record.check_out_time,
      distance: result.distance,
      duration_minutes: result.record.work_duration_minutes,
    },
  });
  return sendSuccess(res, { attendance: result.record }, 'Check-out berhasil.');
});
