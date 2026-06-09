import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Spinner, ErrorNote, Th, Td, EmptyState } from '../components/ui.jsx';
import { fmtDateTime } from '../lib/format.js';

const ACTION_STYLES = {
  CHECK_IN: 'bg-emerald-100 text-emerald-700',
  CHECK_OUT: 'bg-blue-100 text-blue-700',
  CREATE_EMPLOYEE: 'bg-purple-100 text-purple-700',
  UPDATE_EMPLOYEE: 'bg-amber-100 text-amber-700',
  UPDATE_OFFICE: 'bg-cyan-100 text-cyan-700',
  CORRECT_ATTENDANCE: 'bg-orange-100 text-orange-700',
};

export default function AuditLogs() {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/audit-logs?limit=200').then((d) => setLogs(d.logs)).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!logs) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <p className="text-sm text-slate-500">200 aktivitas terakhir.</p>
      </div>

      <div className="card overflow-hidden">
        {logs.length === 0 ? (
          <EmptyState title="Belum ada aktivitas" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Waktu</Th>
                  <Th>Aktor</Th>
                  <Th>Aksi</Th>
                  <Th>Target</Th>
                  <Th>Catatan</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.log_id} className="hover:bg-slate-50">
                    <Td className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(l.created_at)}</Td>
                    <Td className="font-medium text-slate-900">{l.actor_name}</Td>
                    <Td>
                      <span className={`badge ${ACTION_STYLES[l.action] || 'bg-slate-100 text-slate-600'}`}>
                        {l.action}
                      </span>
                    </Td>
                    <Td className="text-xs text-slate-500">
                      {l.target_type}
                      {l.target_id ? ` · ${l.target_id.slice(0, 8)}…` : ''}
                    </Td>
                    <Td className="max-w-xs truncate text-slate-600" title={l.notes}>{l.notes || '—'}</Td>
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
