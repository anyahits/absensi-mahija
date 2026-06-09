import { v4 as uuid } from 'uuid';
import { SheetTable } from './sheetsRepo.js';
import { SHEETS } from '../config/sheetsSchema.js';
import { env } from '../config/env.js';
import { nowIso } from '../utils/time.js';

const table = new SheetTable(SHEETS.OFFICES);

function normalize(office) {
  if (!office) return null;
  return {
    ...office,
    latitude: Number(office.latitude),
    longitude: Number(office.longitude),
    radius_meter: Number(office.radius_meter) || env.defaults.radiusMeter,
  };
}

export async function findById(id) {
  const office = await table.findOne((o) => o.office_id === id);
  return normalize(office);
}

export async function listAll() {
  const rows = await table.findAll();
  return rows.map(normalize);
}

/** The first office, used as a fallback when an employee has no office assigned. */
export async function getDefaultOffice() {
  const rows = await table.findAll();
  return rows.length ? normalize(rows[0]) : null;
}

export async function create(input) {
  const now = nowIso();
  const record = {
    office_id: uuid(),
    office_name: input.office_name,
    latitude: String(input.latitude),
    longitude: String(input.longitude),
    radius_meter: String(input.radius_meter ?? env.defaults.radiusMeter),
    timezone: input.timezone || env.defaults.timezone,
    created_at: now,
    updated_at: now,
  };
  await table.insert(record);
  return normalize(record);
}

export async function update(id, patch) {
  const existing = await table.findOne((o) => o.office_id === id);
  if (!existing) return null;

  const next = { updated_at: nowIso() };
  if (patch.office_name !== undefined) next.office_name = patch.office_name;
  if (patch.latitude !== undefined) next.latitude = String(patch.latitude);
  if (patch.longitude !== undefined) next.longitude = String(patch.longitude);
  if (patch.radius_meter !== undefined) next.radius_meter = String(patch.radius_meter);
  if (patch.timezone !== undefined) next.timezone = patch.timezone;

  const merged = await table.updateRow(existing, next);
  return { existing: normalize(existing), updated: normalize(merged) };
}
