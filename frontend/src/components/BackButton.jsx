import { Link } from 'react-router-dom';

/**
 * Unified interactive back-navigation button with animated arrow icon for light and dark surfaces.
 */
export function BackButton({ to, label, theme = 'light', className = '' }) {
  const styles =
    theme === 'dark'
      ? 'bg-white/10 border-white/20 text-white backdrop-blur-sm hover:bg-white/20 hover:border-teal-300/60 hover:text-teal-200'
      : 'bg-white border-slate-200/90 text-slate-700 shadow-xs hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50/40 hover:shadow-sm';

  return (
    <Link
      to={to}
      className={`group inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold active:scale-[0.98] transition-all duration-200 ${styles} ${className}`}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 5 7.5 10l5 5" />
      </svg>
      <span>{label}</span>
    </Link>
  );
}
