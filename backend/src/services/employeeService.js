import { v4 as uuid } from 'uuid';
import { SheetTable } from './sheetsRepo.js';
import { SHEETS, ROLES, EMPLOYEE_STATUS } from '../config/sheetsSchema.js';
import { nowIso } from '../utils/time.js';
import { hashPassword } from '../utils/security.js';

const table = new SheetTable(SHEETS.EMPLOYEES);

/** Strip sensitive fields before returning to any client. */
export function toPublic(emp) {
  if (!emp) return null;
  const { password_hash, _row, ...rest } = emp;
  return rest;
}

export async function findById(id) {
  return table.findOne((e) => e.employee_id === id);
}

export async function findByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase();
  return table.findOne((e) => String(e.email).trim().toLowerCase() === normalized);
}

export async function listAll() {
  const rows = await table.findAll();
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function create(input) {
  const existing = await findByEmail(input.email);
  if (existing) {
    const err = new Error('Email sudah terdaftar');
    err.code = 'EMAIL_TAKEN';
    throw err;
  }
  const now = nowIso();
  const record = {
    employee_id: uuid(),
    name: input.name,
    email: String(input.email).trim().toLowerCase(),
    phone: input.phone || '',
    password_hash: await hashPassword(input.password),
    role: input.role || ROLES.EMPLOYEE,
    status: input.status || EMPLOYEE_STATUS.ACTIVE,
    office_id: input.office_id || '',
    created_at: now,
    updated_at: now,
  };
  await table.insert(record);
  return record;
}

export async function update(id, patch) {
  const existing = await findById(id);
  if (!existing) return null;

  const next = { updated_at: nowIso() };
  if (patch.name !== undefined) next.name = patch.name;
  if (patch.phone !== undefined) next.phone = patch.phone;
  if (patch.role !== undefined) next.role = patch.role;
  if (patch.status !== undefined) next.status = patch.status;
  if (patch.office_id !== undefined) next.office_id = patch.office_id;
  if (patch.email !== undefined) next.email = String(patch.email).trim().toLowerCase();
  if (patch.password) next.password_hash = await hashPassword(patch.password);

  const merged = await table.updateRow(existing, next);
  return merged;
}
