import { useState } from 'react';
import { apiClient, extractApiError } from '../../services/api';
import { formatDateOnly } from '../../utils/format';
import { ErrorBanner } from '../Feedback';
import { Modal } from '../Modal';

export function BookingRequestModal({
  bookingId,
  travellerCount,
  modalType,
  options,
  loadingOptions,
  initialError,
  onClose,
  onSuccess,
}) {
  const [reason, setReason] = useState('');
  const [selectedDepId, setSelectedDepId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const effectiveDepId = selectedDepId || options[0]?._id || '';
  const displayError = error || initialError;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (reason.trim().length < 5) {
      setError('Please provide a reason (at least 5 characters).');
      return;
    }
    if (modalType === 'reschedule' && !effectiveDepId) {
      setError('Please select an alternate future departure date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: modalType,
        reason: reason.trim(),
      };
      if (modalType === 'reschedule') {
        payload.newDepartureId = effectiveDepId;
      }
      await apiClient.post(`/bookings/${bookingId}/requests`, payload);
      await onSuccess();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit request'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(modalType)}
      onClose={onClose}
      title={modalType === 'cancel' ? 'Request Booking Cancellation' : 'Request Departure Reschedule'}
    >
      <ErrorBanner error={displayError} />

      <form onSubmit={handleSubmit} className="space-y-4">
        {modalType === 'reschedule' && (
          <div>
            <label htmlFor="resched-dep" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Select New Future Departure
            </label>
            {loadingOptions ? (
              <p className="text-xs text-slate-500">Loading available dates...</p>
            ) : options.length === 0 ? (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                No other future departures in this package have enough seats ({travellerCount} needed).
              </p>
            ) : (
              <select
                id="resched-dep"
                required
                value={effectiveDepId}
                onChange={(e) => setSelectedDepId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {options.map((dep) => (
                  <option key={dep._id} value={dep._id}>
                    {formatDateOnly(dep.date)} ({dep.remainingSeats} seats left)
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div>
          <label htmlFor="req-reason" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
            Reason (5–500 characters)
          </label>
          <textarea
            id="req-reason"
            required
            minLength={5}
            maxLength={500}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe why you need to cancel or reschedule..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={
              submitting ||
              (modalType === 'reschedule' && (loadingOptions || options.length === 0))
            }
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2 text-xs font-extrabold text-white hover:from-orange-600 hover:to-orange-700 disabled:opacity-45 cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
