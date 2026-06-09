import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { StatCard, Spinner, ErrorNote, StatusBadge, Th, Td, EmptyState } from '../components/ui.jsx';
import { fmtTime, fmtDate } from '../lib/format.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/dashboard').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  const { totals, today_status, recent_today } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500">
          {fmtDate(data.date)} · Zona waktu {data.timezone}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Karyawan" value={totals.employees} icon="👥" />
        <StatCard label="Karyawan Aktif" value={totals.active_employees} icon="✅" accent="text-emerald-600" />
        <StatCard label="Check-in Hari Ini" value={totals.checked_in_today} icon="🕒" accent="text-brand-600" />
        <StatCard label="Belum Hadir" value={totals.absent_today} icon="🚫" accent="text-red-600" />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Hadir" value={today_status.present} accent="text-emerald-600" />
        <StatCard label="Terlambat" value={today_status.late} accent="text-amber-600" />
        <StatCard label="Belum Check-out" value={today_status.not_checked_out} accent="text-blue-600" />
        <StatCard label="Pulang Cepat" value={today_status.early_leave} accent="text-orange-600" />
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Absensi Hari Ini</h2>
          <Link to="/attendance" className="text-sm font-medium text-brand-600 hover:underline">
            Lihat semua →
          </Link>
        </div>
        {recent_today.length === 0 ? (
          <EmptyState title="Belum ada absensi hari ini" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Karyawan</Th>
                  <Th>Check-in</Th>
                  <Th>Check-out</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_today.map((r) => (
                  <tr key={r.attendance_id}>
                    <Td className="font-medium text-slate-900">{r.employee_name}</Td>
                    <Td>{fmtTime(r.check_in_time)}</Td>
                    <Td>{fmtTime(r.check_out_time)}</Td>
                    <Td><StatusBadge status={r.status} /></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
