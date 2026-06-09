// Small presentational helpers shared across pages.

export function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDuration(minutes) {
  if (minutes === null || minutes === undefined || minutes === '') return '—';
  const m = Number(minutes);
  if (!Number.isFinite(m)) return '—';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h > 0 ? `${h}j ${mm}m` : `${mm}m`;
}

export const STATUS_STYLES = {
  Hadir: 'bg-emerald-100 text-emerald-700',
  Terlambat: 'bg-amber-100 text-amber-700',
  'Belum Check-out': 'bg-blue-100 text-blue-700',
  'Pulang Cepat': 'bg-orange-100 text-orange-700',
};

export function statusClass(status) {
  return STATUS_STYLES[status] || 'bg-slate-100 text-slate-600';
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoStr(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
