export function CardGridSkeleton({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-xs"
        >
          <div className="aspect-[4/3] skeleton-shimmer" />
          <div className="p-5 space-y-3">
            <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-full rounded-lg skeleton-shimmer" />
            <div className="h-4 w-2/3 rounded-lg skeleton-shimmer" />
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="h-6 w-24 rounded-lg skeleton-shimmer" />
              <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden" aria-busy="true">
      <div className="h-11 bg-slate-50 border-b border-slate-200/70 px-5 flex items-center gap-4">
        <div className="h-3.5 w-28 rounded skeleton-shimmer" />
        <div className="h-3.5 w-24 rounded skeleton-shimmer" />
        <div className="h-3.5 w-20 rounded skeleton-shimmer ml-auto" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="h-4 w-48 rounded skeleton-shimmer" />
              <div className="h-3 w-32 rounded skeleton-shimmer" />
            </div>
            <div className="h-6 w-20 rounded-full skeleton-shimmer" />
            <div className="h-8 w-24 rounded-lg skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LoadingState({ label = 'Loading...', variant = 'spinner', count = 3 }) {
  if (variant === 'cards') {
    return <CardGridSkeleton count={count} />;
  }
  if (variant === 'table') {
    return <TableSkeleton rows={count} />;
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-up">
      <div className="relative h-11 w-11">
        <div className="absolute inset-0 rounded-full border-3 border-teal-100" />
        <div className="absolute inset-0 rounded-full border-3 border-transparent border-t-teal-600 border-r-cyan-500 animate-spin" />
      </div>
      <p className="mt-3.5 text-sm font-semibold text-slate-600">{label}</p>
    </div>
  );
}

export function ErrorBanner({ error, onRetry }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message;
  const fields = typeof error === 'object' ? error.fields : null;
  const fieldEntries = fields ? Object.entries(fields) : [];

  return (
    <div
      role="alert"
      className="animate-scale-in rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3.5 text-sm text-rose-950 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div>
            <p className="font-semibold text-rose-900">{message || 'Something went wrong'}</p>
            {fieldEntries.length > 0 && (
              <ul className="mt-1.5 list-disc list-inside text-xs text-rose-800 space-y-0.5">
                {fieldEntries.map(([field, msg]) => (
                  <li key={field}>
                    <span className="font-semibold">{field}:</span> {msg}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-10 sm:p-12 text-center shadow-xs animate-fade-up">
      <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200/70 text-teal-600">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      </div>
      <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const BADGE_CLASSES = {
  confirmed: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  paid: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  approved: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  active: { pill: 'bg-teal-50 text-teal-700 border-teal-200', dot: 'bg-teal-500' },
  completed: { pill: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  pending: { pill: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  refunded: { pill: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  cancelled: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  rejected: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  inactive: { pill: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
};

export function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const styles = BADGE_CLASSES[key] || {
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${styles.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {label || status}
    </span>
  );
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 border-t border-slate-200/80">
      <p className="text-xs font-medium text-slate-600">
        Showing page <span className="font-bold text-slate-900">{page}</span> of{' '}
        <span className="font-bold text-slate-900">{pages}</span>{' '}
        <span className="text-slate-400">·</span>{' '}
        <span className="font-semibold text-slate-800">{total}</span> total results
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50/50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          ← Previous
        </button>
        <button
          type="button"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50/50 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
