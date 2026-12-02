export function Modal({ open, title, onClose, maxWidth = 'max-w-lg', children }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className={`${maxWidth} w-full animate-scale-in rounded-3xl bg-white border border-slate-200/90 p-6 shadow-2xl shadow-slate-950/30 space-y-4`}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h3 className="text-lg font-extrabold text-slate-900 font-display">{title}</h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900 text-lg font-bold leading-none transition-colors cursor-pointer"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
