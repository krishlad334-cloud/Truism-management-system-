import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../components/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';
import { formatDateOnly, formatINR } from '../utils/format';

const STATUS_TABS = [
  { value: '', label: 'All Bookings' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function BookingsHistoryPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchBookings = useCallback(async () => {
    const params = { page, limit: 10 };
    if (statusFilter) params.status = statusFilter;
    const res = await apiClient.get('/bookings', { params });
    return res.data.data;
  }, [page, statusFilter]);

  const { data, loading, error, reload } = useAsyncData(
    fetchBookings,
    'Unable to load your bookings'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-11 border-b border-slate-800">
        <div className="tn-container flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
              Traveller Portal
            </span>
            <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold font-display">
              My Tour Bookings
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Track trip confirmations, download digital passes, or request departure reschedules.
            </p>
          </div>

          <Link
            to="/packages"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all self-start sm:self-auto"
          >
            + Book Another Tour
          </Link>
        </div>
      </div>

      <div className="tn-container py-8 space-y-6">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {error && <ErrorBanner error={error} onRetry={reload} />}

        {loading ? (
          <LoadingState variant="table" count={5} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="No tour reservations match this filter yet."
            action={
              <Link
                to="/packages"
                className="inline-flex rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Explore Tour Packages →
              </Link>
            }
          />
        ) : (
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/80 text-sm">
                <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Booking Code</th>
                    <th className="px-5 py-3.5">Tour Package</th>
                    <th className="px-5 py-3.5">Travel Date</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5">Total Fare</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((b) => (
                    <tr key={b._id} className="hover:bg-teal-50/30 transition-colors">
                      <td className="px-5 py-4 font-extrabold text-teal-700 whitespace-nowrap font-display">
                        {b.bookingCode}
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          r{b.revision}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{b.packageSnapshot?.title}</p>
                        <p className="text-xs text-slate-500">{b.packageSnapshot?.destinationName}</p>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-slate-700">
                        {formatDateOnly(b.travelDate)}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-700 tabular-nums">
                        {b.travellers?.length || 0}
                      </td>
                      <td className="px-5 py-4 font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                        {formatINR(b.totalPaise)}
                      </td>
                      <td className="px-5 py-4">
                        {b.payment ? <StatusBadge status={b.payment.status} /> : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <Link
                          to={`/account/bookings/${b._id}`}
                          className="inline-flex items-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors"
                        >
                          Manage →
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
    </div>
  );
}
