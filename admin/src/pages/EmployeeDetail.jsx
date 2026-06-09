import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Spinner, ErrorNote, Th, Td, EmptyState, StatusBadge } from '../components/ui.jsx';
import { fmtDate, fmtTime, fmtDuration } from '../lib/format.js';

export default function EmployeeDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/admin/employees/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <ErrorNote message={error} />;
  if (!data) return <Spinner />;

  const { employee, attendance } = data;

  const Info = ({ label, value }) => (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-medium">{value || '—'}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <Link to="/employees" className="text-sm text-brand-600 hover:underline">← Kembali ke Karyawan</Link>

      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-700">
            {employee.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold">{employee.name}</h1>
            <p className="text-sm text-slate-500">{employee.email}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Info label="Telepon" value={employee.phone} />
          <Info label="Role" value={employee.role} />
          <Info label="Status" value={employee.status} />
          <Info label="Bergabung" value={fmtDate(employee.created_at)} />
        </div>
      </div>

      <div className="card">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Riwayat Absensi (60 terakhir)</h2>
        </div>
        {attendance.length === 0 ? (
          <EmptyState title="Belum ada riwayat absensi" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Tanggal</Th>
                  <Th>Check-in</Th>
                  <Th>Check-out</Th>
                  <Th>Durasi</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((r) => (
                  <tr key={r.attendance_id}>
                    <Td className="font-medium text-slate-900">{fmtDate(r.local_date)}</Td>
                    <Td>{fmtTime(r.check_in_time)}</Td>
                    <Td>{fmtTime(r.check_out_time)}</Td>
                    <Td>{fmtDuration(r.work_duration_minutes)}</Td>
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
