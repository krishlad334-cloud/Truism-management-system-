import { formatDateTimeIST } from '../../utils/format';
import { StatusBadge } from '../Feedback';

export function RequestTimeline({ requests = [], emptyText = 'No requests submitted for this booking.' }) {
  if (!requests.length) {
    return <p className="text-sm text-slate-500">{emptyText}</p>;
  }

  return (
    <div className="space-y-3">
      {requests.map((reqItem) => (
        <div
          key={reqItem._id}
          className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-extrabold uppercase text-xs tracking-wider text-teal-700">
                {reqItem.type} Request
              </span>
              <StatusBadge status={reqItem.status} />
            </div>
            <span className="text-xs text-slate-500">
              Submitted: {formatDateTimeIST(reqItem.createdAt)}
            </span>
          </div>
          <p className="text-slate-800">
            <span className="font-bold">Reason:</span> {reqItem.reason}
          </p>
          {reqItem.adminNote && (
            <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
              <span className="font-bold text-slate-900">Admin Note:</span> {reqItem.adminNote}
            </p>
          )}
          {reqItem.reviewedAt && (
            <p className="text-xs text-slate-500">
              Reviewed: {formatDateTimeIST(reqItem.reviewedAt)}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
