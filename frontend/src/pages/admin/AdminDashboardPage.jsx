import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../../components/Feedback';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient } from '../../services/api';
import { formatDateOnly, formatINR } from '../../utils/format';

export function AdminDashboardPage() {
  const fetchDashboard = useCallback(async () => {
    const [dashRes, reqRes] = await Promise.all([
      apiClient.get('/admin/dashboard'),
      apiClient.get('/admin/requests', { params: { status: 'pending', limit: 1 } }),
    ]);
    return {
      ...dashRes.data.data,
      pendingRequestsCount: reqRes.data.data?.pagination?.total || 0,
    };
  }, []);

  const { data, loading, error, reload } = useAsyncData(
    fetchDashboard,
    'Unable to load dashboard overview'
  );

  if (loading) return <LoadingState label="Loading live operations telemetry..." />;
  if (error) return <ErrorBanner error={error} onRetry={reload} />;
  if (!data) return null;

  const totalBookings = Number(data.bookingCount) || 0;
  const cancelledBookings = Number(data.cancelledCount) || 0;
  const activeOrDoneBookings = Math.max(0, totalBookings - cancelledBookings);
  const fulfilmentRate =
    totalBookings > 0 ? Math.round((activeOrDoneBookings / totalBookings) * 100) : 100;

  const cards = [
    {
      label: 'Demo Revenue (Paid)',
      value: formatINR(data.demoRevenuePaise),
      sub: 'Simulated paid settlements',
      highlight: 'from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white border-slate-800',
      labelTone: 'text-teal-300',
      subTone: 'text-slate-300',
    },
    {
      label: 'Total Bookings',
      value: totalBookings,
      sub: `${activeOrDoneBookings} active / completed`,
      highlight: 'bg-white text-slate-900 border-slate-200/90',
      labelTone: 'text-slate-500',
      subTone: 'text-teal-700',
    },
    {
      label: 'Customers',
      value: data.customerCount,
      sub: 'Registered traveller profiles',
      highlight: 'bg-white text-slate-900 border-slate-200/90',
      labelTone: 'text-slate-500',
      subTone: 'text-slate-500',
    },
    {
      label: 'Published Packages',
      value: data.packageCount,
      sub: 'Catalog tour circuits',
      highlight: 'bg-white text-slate-900 border-slate-200/90',
      labelTone: 'text-slate-500',
      subTone: 'text-slate-500',
    },
    {
      label: 'Tour Fleet',
      value: data.vehicleCount,
      sub: 'Active coaches & cars',
      highlight: 'bg-white text-slate-900 border-slate-200/90',
      labelTone: 'text-slate-500',
      subTone: 'text-slate-500',
    },
    {
      label: 'Cancelled Bookings',
      value: cancelledBookings,
      sub: 'Refunded seat releases',
      highlight: 'bg-rose-50/80 text-rose-900 border-rose-200/80',
      labelTone: 'text-rose-700',
      subTone: 'text-rose-600',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Row with Single Unified Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Operations Overview
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Live database metrics across fleet, itineraries, bookings, and simulated revenue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/requests"
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
          >
            Review Requests Queue
            {data.pendingRequestsCount > 0 ? ` (${data.pendingRequestsCount})` : ''}
          </Link>
          <Link
            to="/admin/packages/new"
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition-colors"
          >
            + New Tour Package
          </Link>
        </div>
      </div>

      {data.pendingRequestsCount > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-bold text-amber-900">
            {data.pendingRequestsCount} pending cancellation/reschedule{' '}
            {data.pendingRequestsCount === 1 ? 'request awaits' : 'requests await'} admin decision.
          </p>
          <Link
            to="/admin/requests"
            className="text-xs font-extrabold text-amber-900 underline hover:text-orange-700"
          >
            Open Queue →
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card, idx) => (
          <div
            key={card.label}
            className={`rounded-3xl border p-6 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
              idx === 0 ? `bg-gradient-to-br ${card.highlight}` : card.highlight
            }`}
          >
            <p className={`text-[11px] font-extrabold uppercase tracking-wider ${card.labelTone}`}>
              {card.label}
            </p>
            <p className="mt-2.5 text-3xl sm:text-4xl font-extrabold tabular-nums font-display">
              {card.value}
            </p>
            <p className={`mt-1.5 text-xs font-semibold ${card.subTone}`}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Live Visual Fulfilment Ratio Card (Non-Redundant) */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 font-display">
              Booking Retention Ratio
            </h3>
          </div>
          <span className="text-sm font-extrabold text-teal-700 tabular-nums">
            {fulfilmentRate}% retained
          </span>
        </div>

        <div className="space-y-2.5">
          <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-700"
              style={{ width: `${fulfilmentRate}%` }}
            />
            {cancelledBookings > 0 && (
              <div
                className="h-full bg-rose-400 transition-all duration-700"
                style={{ width: `${100 - fulfilmentRate}%` }}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
              Active &amp; Completed: <strong className="text-slate-900">{activeOrDoneBookings}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              Cancelled: <strong className="text-slate-900">{cancelledBookings}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 font-display">
              Recent Bookings (Latest 5)
            </h3>
            <p className="text-xs text-slate-500">Click any booking code to inspect full manifest</p>
          </div>
          <Link
            to="/admin/bookings"
            className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors"
          >
            View All Bookings →
          </Link>
        </div>

        {(!data.recentBookings || data.recentBookings.length === 0) ? (
          <p className="p-6 text-sm text-slate-500">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Travel Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5 font-extrabold font-display">
                      <Link to={`/admin/bookings/${b._id}`} className="text-teal-700 hover:underline">
                        {b.bookingCode}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{b.userId?.name || b.contactName}</p>
                      <p className="text-xs text-slate-500">{b.userId?.email || b.contactEmail}</p>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">
                      {b.packageSnapshot?.title}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                      {formatDateOnly(b.travelDate)}
                    </td>
                    <td className="px-5 py-3.5 font-extrabold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatINR(b.totalPaise)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
