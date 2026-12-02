import { useCallback, useState } from 'react';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient, extractApiError } from '../../services/api';

const EMPTY_FORM = {
  name: '',
  type: 'tempo',
  registrationNo: '',
  capacity: 12,
  driverName: '',
  driverPhone: '',
  imageUrl: '/images/hero-alpine.jpg',
  active: true,
};

export function AdminVehiclesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const fetchVehicles = useCallback(async () => {
    const params = { page, limit: 10 };
    if (q.trim()) params.q = q.trim();
    const res = await apiClient.get('/admin/vehicles', { params });
    return res.data.data;
  }, [page, q]);

  const { data, loading, error, reload } = useAsyncData(
    fetchVehicles,
    'Unable to load vehicles'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(vehicle) {
    setEditingId(vehicle._id);
    setForm({
      name: vehicle.name,
      type: vehicle.type,
      registrationNo: vehicle.registrationNo,
      capacity: vehicle.capacity,
      driverName: vehicle.driverName,
      driverPhone: vehicle.driverPhone || '',
      imageUrl: vehicle.imageUrl || '',
      active: Boolean(vehicle.active),
    });
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        registrationNo: form.registrationNo.trim().toUpperCase(),
        capacity: Number(form.capacity),
        driverName: form.driverName.trim(),
        driverPhone: form.driverPhone.trim(),
        imageUrl: form.imageUrl.trim(),
        active: Boolean(form.active),
      };
      if (editingId) {
        await apiClient.patch(`/admin/vehicles/${editingId}`, payload);
      } else {
        await apiClient.post('/admin/vehicles', payload);
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save vehicle'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(vehicle) {
    if (!window.confirm(`Deactivate vehicle "${vehicle.name}" (${vehicle.registrationNo})?`)) return;
    setActionError(null);
    try {
      await apiClient.delete(`/admin/vehicles/${vehicle._id}`);
      reload();
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to deactivate vehicle'));
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Tour Fleet &amp; Vehicles
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage fleet capacity, registration plates, and assigned drivers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQ(searchInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, reg no, driver..."
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={openCreate}
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
          >
            + Add Vehicle
          </button>
        </div>
      </div>

      <ErrorBanner error={actionError || error} onRetry={reload} />

      {loading ? (
        <LoadingState variant="table" count={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No vehicles found" description="Add a vehicle before creating packages." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Reg. No</th>
                  <th className="px-5 py-3.5">Capacity</th>
                  <th className="px-5 py-3.5">Driver</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((v) => (
                  <tr key={v._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900">{v.name}</td>
                    <td className="px-5 py-3.5 capitalize text-slate-700">{v.type}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{v.registrationNo}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-800 tabular-nums">{v.capacity} seats</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      <p className="font-bold text-slate-900">{v.driverName}</p>
                      {v.driverPhone && <p>{v.driverPhone}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={v.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                      {v.active && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(v)}
                          className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-5">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Vehicle' : 'Add Vehicle'}
      >
        <ErrorBanner error={formError} />

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Vehicle Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                <option value="bus">Bus</option>
                <option value="tempo">Tempo</option>
                <option value="car">Car</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Reg. Number
              </label>
              <input
                type="text"
                required
                value={form.registrationNo}
                onChange={(e) => setForm((p) => ({ ...p, registrationNo: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm uppercase text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Capacity (1–60)
              </label>
              <input
                type="number"
                required
                min={1}
                max={60}
                value={form.capacity}
                onChange={(e) => setForm((p) => ({ ...p, capacity: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Driver Name
              </label>
              <input
                type="text"
                required
                value={form.driverName}
                onChange={(e) => setForm((p) => ({ ...p, driverName: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Driver Phone (Demo)
              </label>
              <input
                type="text"
                value={form.driverPhone}
                onChange={(e) => setForm((p) => ({ ...p, driverPhone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Image URL (Optional)
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
              className="accent-teal-600"
            />
            Active vehicle
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2 text-xs font-extrabold text-white hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
