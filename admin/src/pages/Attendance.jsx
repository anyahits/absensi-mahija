import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api.js';
import { Spinner, ErrorNote, Th, Td, EmptyState, StatusBadge, Modal } from '../components/ui.jsx';
import { fmtDate, fmtTime, fmtDuration, todayStr, daysAgoStr } from '../lib/format.js';

const STATUSES = ['Hadir', 'Terlambat', 'Belum Check-out', 'Pulang Cepat'];

// Convert an ISO timestamp to the value a <input type=datetime-local> expects.
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Attendance() {
  const [filters, setFilters] = useState({
    from: daysAgoStr(7),
    to: todayStr(),
    employee_id: '',
    status: '',
  });
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState(null);
  const [error, setError] = useState('');
  const [correction, setCorrection] = useState(null);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/admin/employees').then((d) => setEmployees(d.employees)).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setRecords(null);
    setError('');
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && qs.append(k, v));
    api
      .get(`/admin/attendance?${qs.toString()}`)
      .then((d) => setRecords(d.attendance))
      .catch((e) => setError(e.message));
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const openCorrection = (r) =>
    setCorrection({
      id: r.attendance_id,
      employee_name: r.employee_name,
      local_date: r.local_date,
      check_in_time: toLocalInput(r.check_in_time),
      check_out_time: toLocalInput(r.check_out_time),
      status: r.status,
      notes: r.notes || '',
      reason: '',
    });

  const setC = (k, v) => setCorrection((c) => ({ ...c, [k]: v }));

  const saveCorrection = async () => {
    setBusy(true);
    setFormError('');
    try {
      const c = correction;
      const payload = { reason: c.reason, status: c.status, notes: c.notes };
      if (c.check_in_time) payload.check_in_time = new Date(c.check_in_time).toISOString();
      if (c.check_out_time) payload.check_out_time = new Date(c.check_out_time).toISOString();
      await api.put(`/admin/attendance/${c.id}/correction`, payload);
      setCorrection(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Absensi</h1>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label">Dari</label>
            <input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
          </div>
          <div>
            <label className="label">Sampai</label>
            <input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
          </div>
          <div>
            <label className="label">Karyawan</label>
            <select className="input" value={filters.employee_id} onChange={(e) => setFilter('employee_id', e.target.value)}>
              <option value="">Semua</option>
              {employees.map((e) => (
                <option key={e.employee_id} value={e.employee_id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
              <option value="">Semua</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full" onClick={load}>Terapkan</button>
          </div>
        </div>
      </div>

      <ErrorNote message={error} />

      <div className="card overflow-hidden">
        {!records ? (
          <Spinner />
        ) : records.length === 0 ? (
          <EmptyState title="Tidak ada data absensi" hint="Coba ubah rentang tanggal atau filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Tanggal</Th>
                  <Th>Karyawan</Th>
                  <Th>Check-in</Th>
                  <Th>Check-out</Th>
                  <Th>Durasi</Th>
                  <Th>Jarak (m)</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.attendance_id} className="hover:bg-slate-50">
                    <Td>{fmtDate(r.local_date)}</Td>
                    <Td className="font-medium text-slate-900">{r.employee_name}</Td>
                    <Td>{fmtTime(r.check_in_time)}</Td>
                    <Td>{fmtTime(r.check_out_time)}</Td>
                    <Td>{fmtDuration(r.work_duration_minutes)}</Td>
                    <Td>
                      <span className="text-xs text-slate-500">
                        in {r.check_in_distance_meter ?? '—'} / out {r.check_out_distance_meter ?? '—'}
                      </span>
                    </Td>
                    <Td><StatusBadge status={r.status} /></Td>
                    <Td className="text-right">
                      <button className="btn-ghost px-3 py-1 text-xs" onClick={() => openCorrection(r)}>Koreksi</button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Correction modal */}
      <Modal
        open={!!correction}
        onClose={() => setCorrection(null)}
        title="Koreksi Absensi Manual"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setCorrection(null)}>Batal</button>
            <button className="btn-primary" onClick={saveCorrection} disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan Koreksi'}
            </button>
          </>
        }
      >
        {correction && (
          <>
            <p className="text-sm text-slate-500">
              {correction.employee_name} · {fmtDate(correction.local_date)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Check-in</label>
                <input type="datetime-local" className="input" value={correction.check_in_time} onChange={(e) => setC('check_in_time', e.target.value)} />
              </div>
              <div>
                <label className="label">Check-out</label>
                <input type="datetime-local" className="input" value={correction.check_out_time} onChange={(e) => setC('check_out_time', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Status</label>
                <select className="input" value={correction.status} onChange={(e) => setC('status', e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Catatan</label>
                <input className="input" value={correction.notes} onChange={(e) => setC('notes', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Alasan koreksi (wajib, masuk audit log)</label>
                <input className="input" value={correction.reason} onChange={(e) => setC('reason', e.target.value)} placeholder="cth: lupa check-out, perangkat error" />
              </div>
            </div>
            <ErrorNote message={formError} />
          </>
        )}
      </Modal>
    </div>
  );
}
