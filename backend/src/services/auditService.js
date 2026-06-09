import { v4 as uuid } from 'uuid';
import { SheetTable } from './sheetsRepo.js';
import { SHEETS } from '../config/sheetsSchema.js';
import { nowIso } from '../utils/time.js';

const table = new SheetTable(SHEETS.AUDIT_LOG);

/**
 * Append an audit entry. `oldValue`/`newValue` are JSON-stringified so the
 * sheet stays readable while preserving structure.
 */
export async function recordAudit({
  actor,
  action,
  targetType,
  targetId,
  oldValue = null,
  newValue = null,
  notes = '',
}) {
  const stringify = (v) =>
    v === null || v === undefined ? '' : typeof v === 'string' ? v : JSON.stringify(v);

  await table.insert({
    log_id: uuid(),
    actor_user_id: actor?.employee_id || actor?.sub || 'system',
    actor_name: actor?.name || 'system',
    action,
    target_type: targetType,
    target_id: String(targetId ?? ''),
    old_value: stringify(oldValue),
    new_value: stringify(newValue),
    notes,
    created_at: nowIso(),
  });
}

export async function listAuditLogs({ limit = 200 } = {}) {
  const rows = await table.findAll();
  return rows
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, limit);
}
