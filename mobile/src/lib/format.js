export function fmtTime(iso) {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

export function fmtShortDate(value) {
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

// Dark-theme status pills: translucent tint + light text, used with NativeWind.
export const STATUS_STYLES = {
  Hadir: { box: 'bg-emerald-500/20', text: 'text-emerald-300' },
  Terlambat: { box: 'bg-amber-500/20', text: 'text-amber-300' },
  'Belum Check-out': { box: 'bg-blue-500/20', text: 'text-blue-300' },
  'Pulang Cepat': { box: 'bg-orange-500/20', text: 'text-orange-300' },
};

export function statusStyle(status) {
  return STATUS_STYLES[status] || { box: 'bg-slate-700', text: 'text-slate-300' };
}
