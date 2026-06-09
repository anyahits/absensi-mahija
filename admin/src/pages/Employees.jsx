import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Spinner, ErrorNote, Th, Td, EmptyState, Modal } from '../components/ui.jsx';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'employee',
  status: 'active',
  office_id: '',
};

export default function Employees() {
  const [employees, setEmployees] = useState(null);
  const [offices, setOffices] = useState([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | { mode, form }
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setError('');
    Promise.all([api.get('/admin/employees'), api.get('/admin/offices')])
      .then(([e, o]) => {
        setEmployees(e.employees);
        setOffices(o.offices);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(load, []);

  const openCreate = () =>
    setModal({ mode: 'create', form: { ...emptyForm, office_id: offices[0]?.office_id || '' } });
  const openEdit = (emp) =>
    setModal({
      mode: 'edit',
      id: emp.employee_id,
      form: {
        name: emp.name,
        email: emp.email,
        phone: emp.phone,
        password: '',
        role: emp.role,
        status: emp.status,
        office_id: emp.office_id,
      },
    });

  const setField = (k, v) => setModal((m) => ({ ...m, form: { ...m.form, [k]: v } }));

  const save = async () => {
    setBusy(true);
    setFormError('');
    try {
      const { form } = modal;
      if (modal.mode === 'create') {
        await api.post('/admin/employees', form);
      } else {
        const patch = { ...form };
        if (!patch.password) delete patch.password; // don't overwrite when blank
        await api.put(`/admin/employees/${modal.id}`, patch);
      }
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote message={error} />;
  if (!employees) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Karyawan</h1>
        <button className="btn-primary" onClick={openCreate}>+ Tambah Karyawan</button>
      </div>

      <div className="card overflow-hidden">
        {employees.length === 0 ? (
          <EmptyState title="Belum ada karyawan" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Nama</Th>
                  <Th>Email</Th>
                  <Th>Telepon</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.employee_id} className="hover:bg-slate-50">
                    <Td className="font-medium text-slate-900">
                      <Link to={`/employees/${e.employee_id}`} className="hover:text-brand-600 hover:underline">
                        {e.name}
                      </Link>
                    </Td>
                    <Td>{e.email}</Td>
                    <Td>{e.phone || '—'}</Td>
                    <Td>
                      <span className={`badge ${e.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                        {e.role}
                      </span>
                    </Td>
                    <Td>
                      <span className={`badge ${e.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {e.status}
                      </span>
                    </Td>
                    <Td className="text-right">
                      <button className="btn-ghost px-3 py-1 text-xs" onClick={() => openEdit(e)}>Edit</button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal?.mode === 'create' ? 'Tambah Karyawan' : 'Edit Karyawan'}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setModal(null)}>Batal</button>
            <button className="btn-primary" onClick={save} disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan'}
            </button>
          </>
        }
      >
        {modal && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Nama</label>
                <input className="input" value={modal.form.name} onChange={(e) => setField('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" value={modal.form.email} onChange={(e) => setField('email', e.target.value)} />
              </div>
              <div>
                <label className="label">Telepon</label>
                <input className="input" value={modal.form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </div>
              <div>
                <label className="label">Role</label>
                <select className="input" value={modal.form.role} onChange={(e) => setField('role', e.target.value)}>
                  <option value="employee">employee</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input" value={modal.form.status} onChange={(e) => setField('status', e.target.value)}>
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Kantor</label>
                <select className="input" value={modal.form.office_id} onChange={(e) => setField('office_id', e.target.value)}>
                  <option value="">— pilih kantor —</option>
                  {offices.map((o) => (
                    <option key={o.office_id} value={o.office_id}>{o.office_name}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">
                  Password {modal.mode === 'edit' && <span className="text-slate-400">(kosongkan jika tidak diubah)</span>}
                </label>
                <input className="input" type="password" value={modal.form.password} onChange={(e) => setField('password', e.target.value)} placeholder="min. 6 karakter" />
              </div>
            </div>
            <ErrorNote message={formError} />
          </>
        )}
      </Modal>
    </div>
  );
}
