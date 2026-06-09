import { Router } from 'express';
import * as employeeController from '../controllers/employeeController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { geoSchema, historyQuerySchema } from '../validation/schemas.js';
import { ROLES } from '../config/sheetsSchema.js';

const router = Router();

// All employee routes require an authenticated employee (admins may also use them).
router.use(authenticate, requireRole(ROLES.EMPLOYEE, ROLES.ADMIN));

router.get('/profile', employeeController.getProfile);
router.get('/attendance/today', employeeController.getToday);
router.get('/attendance/history', validate(historyQuerySchema, 'query'), employeeController.getHistory);
router.post('/attendance/check-in', validate(geoSchema), employeeController.checkIn);
router.post('/attendance/check-out', validate(geoSchema), employeeController.checkOut);

export default router;
