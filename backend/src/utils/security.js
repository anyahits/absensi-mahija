import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const SALT_ROUNDS = 10;

export async function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

/** Sign a JWT carrying the minimal identity needed for RBAC. */
export function signToken(employee) {
  return jwt.sign(
    {
      sub: employee.employee_id,
      role: employee.role,
      name: employee.name,
      email: employee.email,
      office_id: employee.office_id,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  );
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}
