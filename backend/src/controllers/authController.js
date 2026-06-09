import { asyncHandler, sendSuccess, httpError } from '../utils/http.js';
import * as employeeService from '../services/employeeService.js';
import { verifyPassword, signToken } from '../utils/security.js';
import { EMPLOYEE_STATUS } from '../config/sheetsSchema.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const employee = await employeeService.findByEmail(email);

  // Uniform error to avoid leaking which emails exist.
  const invalid = httpError.unauthorized('Email atau password salah.');
  if (!employee) throw invalid;

  const ok = await verifyPassword(password, employee.password_hash);
  if (!ok) throw invalid;

  if (employee.status !== EMPLOYEE_STATUS.ACTIVE) {
    throw httpError.forbidden('Akun Anda nonaktif. Hubungi admin.');
  }

  const token = signToken(employee);
  return sendSuccess(res, {
    token,
    user: employeeService.toPublic(employee),
  }, 'Login berhasil');
});

// Stateless JWT: logout is handled client-side by discarding the token.
// Endpoint exists for symmetry and future token-blacklist support.
export const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, null, 'Logout berhasil');
});

export const me = asyncHandler(async (req, res) => {
  const employee = await employeeService.findById(req.user.employee_id);
  return sendSuccess(res, employeeService.toPublic(employee));
});
