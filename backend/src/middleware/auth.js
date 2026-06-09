import { verifyToken } from '../utils/security.js';
import { httpError } from '../utils/http.js';
import * as employeeService from '../services/employeeService.js';
import { EMPLOYEE_STATUS } from '../config/sheetsSchema.js';

/**
 * Authenticate via Bearer token. Loads the live employee record so that a
 * disabled account is rejected even with a still-valid token, and so RBAC
 * decisions use current (not token-baked) role/status.
 */
export function authenticate(req, _res, next) {
  Promise.resolve()
    .then(async () => {
      const header = req.headers.authorization || '';
      const [scheme, token] = header.split(' ');
      if (scheme !== 'Bearer' || !token) {
        throw httpError.unauthorized('Token tidak ditemukan.');
      }

      let payload;
      try {
        payload = verifyToken(token);
      } catch {
        throw httpError.unauthorized('Token tidak valid atau kedaluwarsa.');
      }

      const employee = await employeeService.findById(payload.sub);
      if (!employee) throw httpError.unauthorized('Akun tidak ditemukan.');
      if (employee.status !== EMPLOYEE_STATUS.ACTIVE) {
        throw httpError.forbidden('Akun Anda nonaktif. Hubungi admin.');
      }

      // Attach a trimmed identity used by controllers / audit logging.
      req.user = {
        employee_id: employee.employee_id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        office_id: employee.office_id,
        status: employee.status,
      };
      req.employee = employee;
      next();
    })
    .catch(next);
}

/** Restrict a route to one or more roles. */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(httpError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(httpError.forbidden('Anda tidak memiliki akses ke resource ini.'));
    }
    next();
  };
}
