import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
  StatusBadge,
} from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient, extractApiError } from '../../services/api';
import { formatDateOnly, formatDateTimeIST, formatINR } from '../../utils/format';

export function AdminRequestsPage() {
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);

  const [modalRequest, setModalRequest] = useState(null);
  const [decisionType, setDecisionType] = useState('approve');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  const fetchRequests = useCallback(async () => {
    const params = { page, limit: 10, status: statusFilter };
    if (typeFilter) params.type = typeFilter;
    const res = await apiClient.get('/admin/requests', { params });
    return res.data.data;
  }, [page, statusFilter, typeFilter]);

  const { data, loading, error, reload } = useAsyncData(
    fetchRequests,
    'Unable to load requests'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  function openDecisionModal(reqItem, decision) {
    setModalRequest(reqItem);
    setDecisionType(decision);
    setAdminNote('');
    setModalError(null);
  }

  async function handleSubmitDecision(e) {
    e.preventDefault();
    if (!modalRequest) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const payload = { decision: decisionType };
      if (adminNote.trim()) {
        payload.adminNote = adminNote.trim();
      }
      await apiClient.patch(`/admin/requests/${modalRequest._id}/decision`, payload);
      setModalRequest(null);
      reload();
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to process request decision'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
            Cancellation &amp; Reschedule Queue
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Atomic approval releases seats &amp; marks demo payment refunded, or swaps future departures.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
            {[
              { id: '', label: 'All Types' },
              { id: 'cancel', label: 'Cancel' },
              { id: 'reschedule', label: 'Reschedule' },
            ].map((tab) => (
              <button
                key={tab.id || 'all'}
                type="button"
                onClick={() => {
                  setTypeFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      <ErrorBanner error={error} onRetry={reload} />

      {loading ? (
        <LoadingState label="Loading change requests queue..." />
      ) : items.length === 0 ? (
        <EmptyState title="No matching requests" description="Customer requests matching the selected filter appear here." />
      ) : (
        <div className="space-y-4">
          {items.map((reqItem) => (
            <div
              key={reqItem._id}
              className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4 hover:border-teal-300 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                      {reqItem.type}
                    </span>
                    <StatusBadge status={reqItem.status} />
                    {reqItem.bookingId?.bookingCode && (
                      <Link
                        to={`/admin/bookings/${reqItem.bookingId._id}`}
                        className="text-sm font-extrabold text-slate-900 hover:text-teal-700 hover:underline font-display"
                      >
                        {reqItem.bookingId.bookingCode}
                      </Link>
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {reqItem.bookingId?.packageSnapshot?.title || 'Booking'} ·{' '}
                    <span className="text-slate-500 font-medium">
                      {reqItem.userId?.name} ({reqItem.userId?.email})
                    </span>
                  </p>
                </div>

                <div className="text-xs text-slate-500 text-right">
                  <p>Submitted: {formatDateTimeIST(reqItem.createdAt)}</p>
                  {reqItem.bookingId?.totalPaise && (
                    <p className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatINR(reqItem.bookingId.totalPaise)} ({reqItem.bookingId.travellers?.length || 0} pax)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
                <p>
                  <span className="font-bold text-slate-900">Current Travel Date:</span>{' '}
                  {formatDateOnly(reqItem.bookingId?.travelDate)}
                </p>
                {reqItem.type === 'reschedule' && (
                  <p>
                    <span className="font-bold text-teal-700">Requested New Date:</span>{' '}
                    {formatDateOnly(reqItem.newDepartureDate)}
                  </p>
                )}
                <p className="sm:col-span-2 text-slate-700">
                  <span className="font-bold text-slate-900">Customer Reason:</span> {reqItem.reason}
                </p>
                {reqItem.adminNote && (
                  <p className="sm:col-span-2 text-slate-600">
                    <span className="font-bold text-slate-900">Admin Note:</span> {reqItem.adminNote}
                  </p>
                )}
              </div>

              {reqItem.status === 'pending' && (
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openDecisionModal(reqItem, 'reject')}
                    className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Reject Request
                  </button>
                  <button
                    type="button"
                    onClick={() => openDecisionModal(reqItem, 'approve')}
                    className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
                  >
                    Approve Request
                  </button>
                </div>
              )}
            </div>
          ))}

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(modalRequest)}
        onClose={() => setModalRequest(null)}
        maxWidth="max-w-md"
        title={
          modalRequest
            ? `${decisionType === 'approve' ? 'Approve' : 'Reject'} ${modalRequest.type} Request`
            : ''
        }
      >
        <ErrorBanner error={modalError} />

        {modalRequest && (
          <>
            <p className="text-xs text-slate-600 leading-relaxed">
              Booking <span className="font-bold text-teal-700">{modalRequest.bookingId?.bookingCode}</span>:{' '}
              {decisionType === 'approve'
                ? modalRequest.type === 'cancel'
                  ? 'Booking will be cancelled, seats released back to batch, and demo payment marked refunded.'
                  : `Booking will move to ${formatDateOnly(modalRequest.newDepartureDate)} and increment revision.`
                : 'Booking will remain unchanged and this request will be marked rejected.'}
            </p>

            <form onSubmit={handleSubmitDecision} className="space-y-4">
              <div>
                <label htmlFor="admin-note" className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1.5">
                  Admin Note (Optional)
                </label>
                <textarea
                  id="admin-note"
                  rows={3}
                  maxLength={500}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Optional note visible to customer..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalRequest(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-xl px-5 py-2 text-xs font-extrabold disabled:opacity-50 cursor-pointer ${
                    decisionType === 'approve'
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  {submitting ? 'Processing...' : `Confirm ${decisionType}`}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </div>
  );
}
