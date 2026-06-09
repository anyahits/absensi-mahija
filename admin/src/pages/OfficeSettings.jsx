import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Spinner, ErrorNote } from '../components/ui.jsx';

export default function OfficeSettings() {
  const [offices, setOffices] = useState(null);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');

  const load = () => {
    setError('');
    api.get('/admin/offices').then((d) => setOffices(d.offices)).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const setField = (id, k, v) =>
    setOffices((list) => list.map((o) => (o.office_id === id ? { ...o, [k]: v } : o)));

  const save = async (office) => {
    setSavingId(office.office_id);
    setError('');
    setNotice('');
    try {
      await api.put(`/admin/offices/${office.office_id}`, {
        office_name: office.office_name,
        latitude: Number(office.latitude),
        longitude: Number(office.longitude),
        radius_meter: Number(office.radius_meter),
        timezone: office.timezone,
      });
      setNotice(`Lokasi "${office.office_name}" tersimpan.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSavingId(null);
    }
  };

  if (error && !offices) return <ErrorNote message={error} />;
  if (!offices) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Lokasi Kantor</h1>
        <p className="text-sm text-slate-500">
          Titik kantor & radius dipakai backend untuk memvalidasi GPS saat check-in/out.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {notice}
        </div>
      )}
      <ErrorNote message={error} />

      {offices.map((o) => (
        <div key={o.office_id} className="card max-w-2xl p-6">
          <h2 className="mb-4 font-semibold">{o.office_name}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Nama Kantor</label>
              <input className="input" value={o.office_name} onChange={(e) => setField(o.office_id, 'office_name', e.target.value)} />
            </div>
            <div>
              <label className="label">Latitude</label>
              <input className="input" type="number" step="any" value={o.latitude} onChange={(e) => setField(o.office_id, 'latitude', e.target.value)} />
            </div>
            <div>
              <label className="label">Longitude</label>
              <input className="input" type="number" step="any" value={o.longitude} onChange={(e) => setField(o.office_id, 'longitude', e.target.value)} />
            </div>
            <div>
              <label className="label">Radius (meter)</label>
              <input className="input" type="number" value={o.radius_meter} onChange={(e) => setField(o.office_id, 'radius_meter', e.target.value)} />
            </div>
            <div>
              <label className="label">Timezone</label>
              <input className="input" value={o.timezone} onChange={(e) => setField(o.office_id, 'timezone', e.target.value)} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button className="btn-primary" onClick={() => save(o)} disabled={savingId === o.office_id}>
              {savingId === o.office_id ? 'Menyimpan...' : 'Simpan'}
            </button>
            <a
              className="text-sm text-brand-600 hover:underline"
              href={`https://www.google.com/maps?q=${o.latitude},${o.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              Lihat di Google Maps ↗
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
