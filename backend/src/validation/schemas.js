import { z } from 'zod';
import { ROLES, EMPLOYEE_STATUS, ATTENDANCE_STATUS } from '../config/sheetsSchema.js';

const lat = z.coerce.number().min(-90).max(90);
const lon = z.coerce.number().min(-180).max(180);
const accuracy = z.coerce.number().min(0).max(10000);

export const loginSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export const geoSchema = z.object({
  latitude: lat,
  longitude: lon,
  gps_accuracy: accuracy,
});

export const historyQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().min(1).max(365).optional(),
});

export const createEmployeeSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter'),
  email: z.string().email('Email tidak valid'),
  phone: z.string().optional().default(''),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.enum([ROLES.ADMIN, ROLES.EMPLOYEE]).optional(),
  status: z.enum([EMPLOYEE_STATUS.ACTIVE, EMPLOYEE_STATUS.INACTIVE]).optional(),
  office_id: z.string().optional().default(''),
});

export const updateEmployeeSchema = z
  .object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    password: z.string().min(6).optional(),
    role: z.enum([ROLES.ADMIN, ROLES.EMPLOYEE]).optional(),
    status: z.enum([EMPLOYEE_STATUS.ACTIVE, EMPLOYEE_STATUS.INACTIVE]).optional(),
    office_id: z.string().optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: 'Tidak ada perubahan' });

export const updateOfficeSchema = z
  .object({
    office_name: z.string().min(2).optional(),
    latitude: lat.optional(),
    longitude: lon.optional(),
    radius_meter: z.coerce.number().min(1).max(5000).optional(),
    timezone: z.string().optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: 'Tidak ada perubahan' });

export const attendanceQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  employee_id: z.string().optional(),
  office_id: z.string().optional(),
  status: z
    .enum([
      ATTENDANCE_STATUS.PRESENT,
      ATTENDANCE_STATUS.LATE,
      ATTENDANCE_STATUS.NOT_CHECKED_OUT,
      ATTENDANCE_STATUS.EARLY_LEAVE,
    ])
    .optional(),
});

export const correctionSchema = z
  .object({
    check_in_time: z.string().optional(),
    check_out_time: z.string().optional(),
    status: z
      .enum([
        ATTENDANCE_STATUS.PRESENT,
        ATTENDANCE_STATUS.LATE,
        ATTENDANCE_STATUS.NOT_CHECKED_OUT,
        ATTENDANCE_STATUS.EARLY_LEAVE,
      ])
      .optional(),
    notes: z.string().optional(),
    reason: z.string().min(3, 'Alasan koreksi wajib diisi (untuk audit log)'),
  })
  .refine(
    (o) =>
      ['check_in_time', 'check_out_time', 'status', 'notes'].some((k) => o[k] !== undefined),
    { message: 'Tidak ada field yang dikoreksi' },
  );
