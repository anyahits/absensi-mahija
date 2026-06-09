import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateOfficeSchema,
  attendanceQuerySchema,
  correctionSchema,
} from '../validation/schemas.js';
import { ROLES } from '../config/sheetsSchema.js';

const router = Router();

// Admin-only.
router.use(authenticate, requireRole(ROLES.ADMIN));

router.get('/dashboard', adminController.getDashboard);

router.get('/employees', adminController.listEmployees);
router.post('/employees', validate(createEmployeeSchema), adminController.createEmployee);
router.get('/employees/:id', adminController.getEmployee);
router.put('/employees/:id', validate(updateEmployeeSchema), adminController.updateEmployee);

router.get('/attendance', validate(attendanceQuerySchema, 'query'), adminController.listAttendance);
router.get('/attendance/export', validate(attendanceQuerySchema, 'query'), adminController.exportAttendance);
router.put('/attendance/:id/correction', validate(correctionSchema), adminController.correctAttendance);

router.get('/offices', adminController.listOffices);
router.put('/offices/:id', validate(updateOfficeSchema), adminController.updateOffice);

router.get('/audit-logs', adminController.getAuditLogs);

export default router;
