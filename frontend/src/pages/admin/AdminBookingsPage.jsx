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
import { formatDateOnly, formatINR } from '../../utils/format';

export function AdminBookingsPage() {
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const fetchBookings = useCallback(async () => {
    const params = { page, limit: 10 };
    if (status) params.status = status;
    if (q.trim()) params.q = q.trim();
    const res = await apiClient.get('/admin/bookings', { params });
    return res.data.data;
  }, [page, q, status]);

  const { data, loading, error, reload } = useAsyncData(
    fetchBookings,
    'Unable to load bookings'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Customer Bookings
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Search reservations by booking code, customer name, or operational status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>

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
              placeholder="Search TN-... or name"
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
                  'tripnova-bookings.csv',
                  ['Code', 'Customer', 'Email', 'Package', 'Travel Date', 'Travellers', 'Total INR', 'Status'],
                  items.map((b) => [
                    b.bookingCode,
                    b.userId?.name || b.contactName,
                    b.userId?.email || b.contactEmail,
                    b.packageSnapshot?.title || '',
                    formatDateOnly(b.travelDate),
                    b.travellers?.length || 0,
                    ((b.totalPaise || 0) / 100).toFixed(2),
                    b.status,
                  ])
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
        <EmptyState title="No bookings found" description="Bookings created by customers will appear here." />
      ) : (
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Travel Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((b) => (
                  <tr key={b._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5 font-extrabold text-teal-700 whitespace-nowrap font-display">
                      {b.bookingCode}
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        r{b.revision}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{b.userId?.name || b.contactName}</p>
                      <p className="text-xs text-slate-500">{b.userId?.email || b.contactEmail}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{b.packageSnapshot?.title}</p>
                      <p className="text-xs text-slate-500">{b.travellers?.length || 0} travellers</p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                      {formatDateOnly(b.travelDate)}
                    </td>
                    <td className="px-5 py-3.5 font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatINR(b.totalPaise)}
                    </td>
                    <td className="px-5 py-3.5">
                      {b.payment ? <StatusBadge status={b.payment.status} /> : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/bookings/${b._id}`}
                        className="inline-flex rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition-colors"
                      >
                        Inspect →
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
