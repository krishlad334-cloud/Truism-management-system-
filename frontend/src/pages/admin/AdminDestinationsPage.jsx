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
import { toSlug } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  slug: '',
  state: '',
  country: 'India',
  description: '',
  imageUrl: '/images/dest-alpine-valley.jpg',
  active: true,
};

export function AdminDestinationsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const fetchDestinations = useCallback(async () => {
    const params = { page, limit: 10 };
    if (q.trim()) params.q = q.trim();
    const res = await apiClient.get('/admin/destinations', { params });
    return res.data.data;
  }, [page, q]);

  const { data, loading, error, reload } = useAsyncData(
    fetchDestinations,
    'Unable to load destinations'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(dest) {
    setEditingId(dest._id);
    setForm({
      name: dest.name,
      slug: dest.slug,
      state: dest.state,
      country: dest.country || 'India',
      description: dest.description,
      imageUrl: dest.imageUrl,
      active: Boolean(dest.active),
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
        slug: form.slug.trim().toLowerCase(),
        state: form.state.trim(),
        country: form.country.trim() || 'India',
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        active: Boolean(form.active),
      };
      if (editingId) {
        await apiClient.patch(`/admin/destinations/${editingId}`, payload);
      } else {
        await apiClient.post('/admin/destinations', payload);
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save destination'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(dest) {
    if (!window.confirm(`Deactivate destination "${dest.name}"?`)) return;
    setActionError(null);
    try {
      await apiClient.delete(`/admin/destinations/${dest._id}`);
      reload();
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to deactivate destination'));
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Destinations
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage scenic travel destinations linked to active holiday packages.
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
              placeholder="Search name or state..."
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
            + Add Destination
          </button>
        </div>
      </div>

      <ErrorBanner error={actionError || error} onRetry={reload} />

      {loading ? (
        <LoadingState variant="table" count={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No destinations found" description="Add a destination to begin building packages." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Destination</th>
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5">State / Country</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((dest) => (
                  <tr key={dest._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={dest.imageUrl}
                          alt={dest.name}
                          className="h-10 w-14 rounded-xl object-cover border border-slate-200"
                        />
                        <span className="font-bold text-slate-900">{dest.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-mono text-slate-500">{dest.slug}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {dest.state}, {dest.country}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={dest.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(dest)}
                        className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                      {dest.active && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(dest)}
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
        title={editingId ? 'Edit Destination' : 'Add Destination'}
      >
        <ErrorBanner error={formError} />

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: editingId ? prev.slug : toSlug(name),
                }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Slug
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                State
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Country
              </label>
              <input
                type="text"
                required
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Image URL (HTTPS or /images/...)
            </label>
            <input
              type="text"
              required
              value={form.imageUrl}
              onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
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
            Active destination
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
              {saving ? 'Saving...' : 'Save Destination'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
