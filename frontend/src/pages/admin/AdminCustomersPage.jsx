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
import { apiClient } from '../../services/api';
import { exportRowsToCsv } from '../../utils/csv';

export function AdminCustomersPage() {
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const fetchCustomers = useCallback(async () => {
    const params = { page, limit: 10 };
    if (q.trim()) params.q = q.trim();
    const res = await apiClient.get('/admin/customers', { params });
    return res.data.data;
  }, [page, q]);

  const { data, loading, error, reload } = useAsyncData(
    fetchCustomers,
    'Unable to load customers'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Customer CRM
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Registered traveller accounts (admin credentials and password hashes strictly excluded).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
              placeholder="Search name, email, phone..."
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {items.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  'tripnova-customers.csv',
                  ['Name', 'Email', 'Phone', 'Status'],
                  items.map((c) => [c.name, c.email, c.phone || '', c.active ? 'active' : 'inactive'])
                )
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors cursor-pointer"
            >
              Export CSV
            </button>
          )}
        </div>
      </div>

      <ErrorBanner error={error} onRetry={reload} />

      {loading ? (
        <LoadingState variant="table" count={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No customers found" description="Registered customers appear here." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c) => (
                  <tr key={c._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 border border-teal-200 text-xs font-extrabold text-teal-700 uppercase">
                          {(c.name || 'C').charAt(0)}
                        </span>
                        <span className="font-bold text-slate-900">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{c.email}</td>
                    <td className="px-5 py-3.5 text-slate-600 tabular-nums">{c.phone || '—'}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.active ? 'active' : 'inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/customers/${c._id}`}
                        className="inline-flex rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition-colors"
                      >
                        View History →
                      </Link>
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
