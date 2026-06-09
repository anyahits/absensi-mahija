import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { ErrorNote } from '../components/ui.jsx';
import { todayStr, daysAgoStr } from '../lib/format.js';

export default function Reports() {
  const [filters, setFilters] = useState({
    from: daysAgoStr(30),
    to: todayStr(),
    employee_id: '',
    status: '',
  });
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/admin/employees').then((d) => setEmployees(d.employees)).catch(() => {});
  }, []);

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  const download = async () => {
    setBusy(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => v && qs.append(k, v));
      // Auth header required -> fetch as blob, then trigger a download.
      const res = await api.raw(`/admin/attendance/export?${qs.toString()}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan_absensi_${filters.from}_${filters.to}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Laporan</h1>

      <div className="card max-w-2xl p-6">
        <h2 className="mb-1 font-semibold">Export Laporan Absensi (CSV)</h2>
        <p className="mb-5 text-sm text-slate-500">
          Pilih rentang tanggal dan filter, lalu unduh data absensi dalam format CSV
          (kompatibel dengan Excel & Google Sheets).
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Dari Tanggal</label>
            <input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
          </div>
          <div>
            <label className="label">Sampai Tanggal</label>
            <input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
          </div>
          <div>
            <label className="label">Karyawan</label>
            <select className="input" value={filters.employee_id} onChange={(e) => setFilter('employee_id', e.target.value)}>
              <option value="">Semua karyawan</option>
              {employees.map((e) => (
                <option key={e.employee_id} value={e.employee_id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
              <option value="">Semua status</option>
              {['Hadir', 'Terlambat', 'Belum Check-out', 'Pulang Cepat'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <ErrorNote message={error} />
        </div>

        <button className="btn-primary mt-4" onClick={download} disabled={busy}>
          {busy ? 'Menyiapkan...' : '⬇ Unduh CSV'}
        </button>
      </div>
    </div>
  );
}
