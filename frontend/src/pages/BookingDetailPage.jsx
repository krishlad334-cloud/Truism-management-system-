import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../components/Feedback';
import { BookingRequestModal } from '../components/bookings/BookingRequestModal';
import { RequestTimeline } from '../components/bookings/RequestTimeline';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient, extractApiError } from '../services/api';
import { generateBookingSlipPdf } from '../utils/bookingSlipPdf';
import {
  formatDateOnly,
  formatDateTimeIST,
  formatINR,
  todayIST,
} from '../utils/format';

export function BookingDetailPage() {
  const { id } = useParams();
  const [modalType, setModalType] = useState(null);
  const [rescheduleOptions, setRescheduleOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [modalLoadError, setModalLoadError] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchBookingAndRequests = useCallback(async () => {
    const [detailRes, reqRes] = await Promise.all([
      apiClient.get(`/bookings/${id}`),
      apiClient.get(`/bookings/${id}/requests`),
    ]);
    return {
      detail: detailRes.data.data,
      requests: reqRes.data.data.items || detailRes.data.data.requests || [],
    };
  }, [id]);

  const { data, loading, error, reload } = useAsyncData(
    fetchBookingAndRequests,
    'Unable to load booking detail'
  );

  async function openRescheduleModal() {
    if (!data?.detail?.booking) return;
    setModalLoadError(null);
    setModalType('reschedule');
    setLoadingOptions(true);
    try {
      const booking = data.detail.booking;
      const res = await apiClient.get(`/packages/${booking.packageId}`);
      const pkg = res.data.data.package;
      const neededSeats = booking.travellers?.length || 1;
      const today = todayIST();
      const eligible = (pkg.departures || []).filter(
        (d) =>
          d._id !== booking.departureId &&
          d.date > today &&
          d.remainingSeats >= neededSeats
      );
      setRescheduleOptions(eligible);
    } catch (err) {
      setModalLoadError(extractApiError(err, 'Unable to load alternate departure dates'));
    } finally {
      setLoadingOptions(false);
    }
  }

  if (loading) return <LoadingState label="Loading booking itinerary and requests..." />;

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner error={error} onRetry={reload} />
        <Link to="/account/bookings" className="text-sm font-bold text-teal-700 hover:underline">
          ← Back to My Bookings
        </Link>
      </div>
    );
  }

  if (!data?.detail?.booking) return null;
  const { booking, payment } = data.detail;
  const requests = data.requests || [];
  const hasPendingRequest = requests.some((r) => r.status === 'pending');
  const canRequestChange =
    booking.status === 'confirmed' &&
    booking.travelDate > todayIST() &&
    !hasPendingRequest;

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh] py-8 sm:py-10">
      <div className="tn-container space-y-6">
        <Link
          to="/account/bookings"
          className="inline-flex items-center text-xs font-bold text-teal-700 hover:underline"
        >
          ← Back to My Bookings
        </Link>

        {/* Booking Pass Card */}
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden animate-fade-up">
          <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-extrabold text-teal-300 font-display">{booking.bookingCode}</span>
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
                <span className="text-xs font-semibold text-slate-300">
                  Rev #{booking.revision}
                </span>
                <StatusBadge status={booking.status} />
                {payment && <StatusBadge status={payment.status} label={`Payment: ${payment.status}`} />}
              </div>
              <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold font-display">
                {booking.packageSnapshot?.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {booking.packageSnapshot?.destinationName} · {booking.packageSnapshot?.nights} Nights /{' '}
                {booking.packageSnapshot?.days} Days
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => generateBookingSlipPdf(booking, payment)}
                className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
              >
                Download PDF Slip
              </button>
              <button
                type="button"
                disabled={!canRequestChange}
                onClick={openRescheduleModal}
                className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                Request Reschedule
              </button>
              <button
                type="button"
                disabled={!canRequestChange}
                onClick={() => {
                  setModalLoadError(null);
                  setModalType('cancel');
                }}
                className="rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 px-4 py-2.5 text-xs font-bold text-rose-200 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Request Cancel
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {hasPendingRequest && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
                A change request is currently awaiting Admin decision. Actions lock until review is complete.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Schedule &amp; Fleet
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Travel Date:</span> {formatDateOnly(booking.travelDate)}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Boarding:</span> {booking.pickupPoint}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Vehicle:</span> {booking.packageSnapshot?.vehicleName}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Primary Contact
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Name:</span> {booking.contactName}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Email:</span> {booking.contactEmail}
                </p>
                <p className="text-slate-700">
                  <span className="font-bold text-slate-900">Phone:</span> {booking.contactPhone}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Demo Payment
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
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                Travellers ({booking.travellers?.length || 0})
              </h2>
              <div className="flex flex-wrap gap-2">
                {(booking.travellers || []).map((t, idx) => (
                  <span
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs"
                  >
                    {t.name} · {t.age} yrs
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Request Timeline */}
        <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
              Audit History
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 font-display">Change Request Timeline</h2>
          </div>
          <RequestTimeline requests={requests} />
        </div>
      </div>

      <BookingRequestModal
        bookingId={id}
        travellerCount={booking.travellers?.length || 1}
        modalType={modalType}
        options={rescheduleOptions}
        loadingOptions={loadingOptions}
        initialError={modalLoadError}
        onClose={() => setModalType(null)}
        onSuccess={() => {
          setModalType(null);
          reload();
        }}
      />
    </div>
  );
}
