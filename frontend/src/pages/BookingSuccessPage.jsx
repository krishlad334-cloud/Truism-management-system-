import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../components/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';
import { generateBookingSlipPdf } from '../utils/bookingSlipPdf';
import { formatDateOnly, formatDateTimeIST, formatINR } from '../utils/format';

export function BookingSuccessPage() {
  const { id } = useParams();
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchBooking = useCallback(async () => {
    const res = await apiClient.get(`/bookings/${id}`);
    return res.data.data;
  }, [id]);

  const { data: detail, loading, error, reload } = useAsyncData(
    fetchBooking,
    'Unable to load booking confirmation'
  );

  if (loading) return <LoadingState label="Generating confirmation pass..." />;

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner error={error} onRetry={reload} />
        <Link to="/account/bookings" className="text-sm font-bold text-teal-700 hover:underline">
          Go to My Bookings →
        </Link>
      </div>
    );
  }

  if (!detail?.booking) return null;
  const { booking, payment } = detail;

  return (
    <div className="bg-[#FAF9F6] min-h-[78vh] py-10 sm:py-14">
      <div className="tn-container animate-scale-in">
        <div className="max-w-6xl mx-auto space-y-6">
        {/* Boarding Pass Container */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-2xl shadow-slate-900/10 overflow-hidden">
          <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-7 sm:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Seat Locked &amp; Demo Confirmed
                </p>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold font-display">
                  {booking.packageSnapshot?.title}
                </h1>
                <p className="text-sm text-teal-200 mt-1 flex flex-wrap items-center gap-2">
                  <span>
                    Booking Code:{' '}
                    <span className="font-extrabold text-white tracking-wide">{booking.bookingCode}</span>{' '}
                    · Revision #{booking.revision}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(booking.bookingCode || '');
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      } catch {
                        setCopiedCode(false);
                      }
                    }}
                    className="rounded-lg bg-white/10 hover:bg-white/20 px-2 py-0.5 text-[11px] font-bold text-teal-200 transition-colors cursor-pointer"
                  >
                    {copiedCode ? '✓ Copied' : 'Copy Code'}
                  </button>
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </div>
          </div>

          <div className="p-7 sm:p-9 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Itinerary Snapshot
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Destination:</span>{' '}
                  {booking.packageSnapshot?.destinationName}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Travel Date:</span>{' '}
                  {formatDateOnly(booking.travelDate)}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Boarding Point:</span> {booking.pickupPoint}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Fleet Vehicle:</span>{' '}
                  {booking.packageSnapshot?.vehicleName}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Demo Settlement
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Total Settled:</span>{' '}
                  <span className="font-extrabold text-teal-700 tabular-nums">
                    {formatINR(booking.totalPaise)}
                  </span>
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Method:</span>{' '}
                  {payment?.method?.toUpperCase()}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Reference:</span> {payment?.reference}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Timestamp:</span>{' '}
                  {formatDateTimeIST(payment?.paidAt)}
                </p>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                Confirmed Travellers ({booking.travellers?.length || 0})
              </h2>
              <div className="flex flex-wrap gap-2">
                {(booking.travellers || []).map((t, idx) => (
                  <span
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs"
                  >
                    {t.name} <span className="text-slate-400">·</span> {t.age} yrs
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-5 border-t border-dashed border-slate-200 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => generateBookingSlipPdf(booking, payment)}
                className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
              >
                Download PDF Booking Slip
              </button>
              <Link
                to={`/account/bookings/${booking._id}`}
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-teal-700 transition-colors"
              >
                Manage Booking →
              </Link>
              <Link
                to="/account/bookings"
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                All My Bookings
              </Link>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
