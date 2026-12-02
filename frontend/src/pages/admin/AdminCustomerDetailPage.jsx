import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../../components/Feedback';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient } from '../../services/api';
import { formatDateOnly, formatINR } from '../../utils/format';

export function AdminCustomerDetailPage() {
  const { id } = useParams();

  const fetchCustomer = useCallback(async () => {
    const res = await apiClient.get(`/admin/customers/${id}`);
    return res.data.data;
  }, [id]);

  const { data, loading, error, reload } = useAsyncData(
    fetchCustomer,
    'Unable to load customer profile'
  );

  if (loading) return <LoadingState label="Loading customer profile..." />;
  if (error) return <ErrorBanner error={error} onRetry={reload} />;
  if (!data?.user) return null;

  const { user, bookings } = data;

  return (
    <div className="space-y-6 animate-fade-up">
      <Link
        to="/admin/customers"
        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
      >
        ← Back to Customers
      </Link>

      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500 text-lg font-extrabold text-slate-950 uppercase font-display">
              {(user.name || 'C').charAt(0)}
            </span>
            <div>
              <h2 className="text-2xl font-extrabold font-display">{user.name}</h2>
              <p className="text-xs text-teal-200">{user.email}</p>
            </div>
          </div>
          <StatusBadge status={user.active ? 'active' : 'inactive'} />
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-600">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
            <p className="text-[11px] font-extrabold uppercase text-slate-400">Email</p>
            <p className="font-bold text-slate-900 mt-0.5">{user.email}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
            <p className="text-[11px] font-extrabold uppercase text-slate-400">Phone</p>
            <p className="font-bold text-slate-900 mt-0.5 tabular-nums">{user.phone || '—'}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
            <p className="text-[11px] font-extrabold uppercase text-slate-400">Address</p>
            <p className="font-bold text-slate-900 mt-0.5">{user.address || '—'}</p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-extrabold text-slate-900 font-display">
            Customer Bookings ({bookings?.length || 0})
          </h3>
        </div>
        {(!bookings || bookings.length === 0) ? (
          <p className="p-6 text-sm text-slate-500">No bookings for this customer.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-sm">
              <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Travel Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-teal-50/35 transition-colors">
                    <td className="px-5 py-3.5 font-extrabold font-display">
                      <Link to={`/admin/bookings/${b._id}`} className="text-teal-700 hover:underline">
                        {b.bookingCode}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{b.packageSnapshot?.title}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDateOnly(b.travelDate)}</td>
                    <td className="px-5 py-3.5 font-extrabold text-slate-900 tabular-nums">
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
