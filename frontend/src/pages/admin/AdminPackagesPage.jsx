import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../../components/Feedback';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient, extractApiError } from '../../services/api';
import { formatINR } from '../../utils/format';

export function AdminPackagesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);

  const fetchPackages = useCallback(async () => {
    const params = { page, limit: 10 };
    if (q.trim()) params.q = q.trim();
    const res = await apiClient.get('/admin/packages', { params });
    return res.data.data;
  }, [page, q]);

  const { data, loading, error, reload } = useAsyncData(
    fetchPackages,
    'Unable to load packages'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  async function handleDeactivate(pkg) {
    if (!window.confirm(`Deactivate package "${pkg.title}"? Existing bookings will remain intact.`)) {
      return;
    }
    setActionError(null);
    try {
      await apiClient.delete(`/admin/packages/${pkg._id}`);
      reload();
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to deactivate package'));
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Tour Packages
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage itineraries, INR pricing, assigned fleet, and departure schedules.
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
              placeholder="Search title or slug..."
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          <Link
            to="/admin/packages/new"
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
          >
            + New Package
          </Link>
        </div>
      </div>

      <ErrorBanner error={actionError || error} onRetry={reload} />

      {loading ? (
        <LoadingState variant="table" count={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No packages found" description="Create a new package to publish tours." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Destination / Fleet</th>
                  <th className="px-5 py-3.5">Duration</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Batches</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((pkg) => (
                  <tr key={pkg._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{pkg.title}</p>
                      <p className="text-xs font-mono text-slate-500">{pkg.slug}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      <p className="font-bold text-slate-900">{pkg.destination?.name || '—'}</p>
                      <p>{pkg.vehicle?.name || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap font-semibold text-slate-700">
                      {pkg.nights}N / {pkg.days}D
                    </td>
                    <td className="px-5 py-3.5 font-extrabold text-teal-700 whitespace-nowrap tabular-nums">
                      {formatINR(pkg.pricePaise)}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-700 tabular-nums">
                      {pkg.departures?.length || 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={pkg.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {pkg.active && (
                        <Link
                          to={`/packages/${pkg._id}`}
                          className="inline-block rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
                        >
                          View
                        </Link>
                      )}
                      <Link
                        to={`/admin/packages/${pkg._id}/edit`}
                        className="inline-block rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors"
                      >
                        Edit
                      </Link>
                      {pkg.active && (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(pkg)}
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
    </div>
  );
}
