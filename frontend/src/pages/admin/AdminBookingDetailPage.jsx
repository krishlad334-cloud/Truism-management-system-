import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../../components/Feedback';
import { RequestTimeline } from '../../components/bookings/RequestTimeline';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient, extractApiError } from '../../services/api';
import { formatDateOnly, formatDateTimeIST, formatINR } from '../../utils/format';

export function AdminBookingDetailPage() {
  const { id } = useParams();
  const [actionError, setActionError] = useState(null);
  const [completing, setCompleting] = useState(false);

  const fetchBookingDetail = useCallback(async () => {
    const res = await apiClient.get(`/admin/bookings/${id}`);
    return res.data.data;
  }, [id]);

  const { data: detail, loading, error, reload } = useAsyncData(
    fetchBookingDetail,
    'Unable to load booking detail'
  );

  async function handleComplete() {
    setActionError(null);
    setCompleting(true);
    try {
      await apiClient.patch(`/admin/bookings/${id}/complete`);
      reload();
    } catch (err) {
      setActionError(extractApiError(err, 'Unable to complete booking'));
    } finally {
      setCompleting(false);
    }
  }

  if (loading) return <LoadingState label="Loading booking manifest..." />;
  if (error) return <ErrorBanner error={error} onRetry={reload} />;
  if (!detail?.booking) return null;

  const { booking, payment, requests } = detail;

  return (
    <div className="space-y-6 animate-fade-up">
      <Link
        to="/admin/bookings"
        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
      >
        ← Back to Bookings
      </Link>

      <ErrorBanner error={actionError} />

      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-6 sm:p-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-teal-300 font-display">{booking.bookingCode}</span>
              <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                Revision #{booking.revision}
              </span>
              <StatusBadge status={booking.status} />
              {payment && <StatusBadge status={payment.status} label={`Payment: ${payment.status}`} />}
            </div>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-display">
              {booking.packageSnapshot?.title}
            </h2>
            <p className="text-sm text-slate-300 mt-0.5">
              {booking.packageSnapshot?.destinationName} · {booking.packageSnapshot?.vehicleName}
            </p>
          </div>

          {booking.status === 'confirmed' && (
            <button
              type="button"
              disabled={completing}
              onClick={handleComplete}
              className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
            >
              {completing ? 'Completing...' : 'Mark Trip Completed'}
            </button>
          )}
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                Customer Account
              </p>
              <p className="font-bold text-slate-900">{booking.userId?.name || booking.contactName}</p>
              <p className="text-xs text-slate-500">{booking.userId?.email || booking.contactEmail}</p>
              <p className="text-xs text-slate-500">Contact: {booking.contactPhone}</p>
              {booking.userId?._id && (
                <Link
                  to={`/admin/customers/${booking.userId._id}`}
                  className="inline-block pt-1.5 text-xs font-extrabold text-teal-700 hover:underline"
                >
                  View customer profile →
                </Link>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                Schedule
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Travel Date:</span> {formatDateOnly(booking.travelDate)}
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Pickup:</span> {booking.pickupPoint}
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Duration:</span>{' '}
                {booking.packageSnapshot?.nights}N / {booking.packageSnapshot?.days}D
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                Simulated Payment
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Total:</span>{' '}
                <span className="font-extrabold text-teal-700 tabular-nums">{formatINR(booking.totalPaise)}</span>
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Method:</span> {payment?.method?.toUpperCase() || '—'}
              </p>
              <p className="text-slate-700">
                <span className="font-bold text-slate-900">Ref:</span> {payment?.reference || '—'}
              </p>
              {payment?.refundedAt && (
                <p className="text-xs font-semibold text-amber-700">
                  Refunded: {formatDateTimeIST(payment.refundedAt)}
                </p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
              Travellers ({booking.travellers?.length || 0})
            </h3>
            <div className="flex flex-wrap gap-2">
              {(booking.travellers || []).map((t, idx) => (
                <span
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs"
                >
                  {t.name} ({t.age} yrs)
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 font-display">Request History</h3>
          <Link to="/admin/requests" className="text-xs font-extrabold text-teal-700 hover:underline">
            Go to Requests Queue →
          </Link>
        </div>
        <RequestTimeline requests={requests} />
      </div>
    </div>
  );
}
