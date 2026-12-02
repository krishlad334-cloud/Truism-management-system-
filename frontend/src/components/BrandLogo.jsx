import { useId } from 'react';

/**
 * Reusable TripNova brand emblem and wordmark styled in Midnight Slate, Ocean Teal, and Sunset Coral.
 */
export function BrandLogo({ variant = 'dark', size = 'md', showTagline = false }) {
  const badgeGradId = useId();
  const sunGradId = useId();

  const sizes = {
    sm: { box: 'h-8 w-8', text: 'text-lg', tag: 'text-[10px]' },
    md: { box: 'h-10 w-10', text: 'text-xl', tag: 'text-[10px]' },
    lg: { box: 'h-12 w-12', text: 'text-2xl', tag: 'text-xs' },
  };
  const current = sizes[size] || sizes.md;
  const primaryText = variant === 'light' ? 'text-white' : 'text-slate-900';
  const accentText = variant === 'light' ? 'text-teal-300' : 'text-teal-600';
  const taglineText = variant === 'light' ? 'text-teal-200/80' : 'text-slate-500';

  return (
    <span className="inline-flex items-center gap-2.5 select-none group">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${current.box} shrink-0 drop-shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`}
      >
        <defs>
          <linearGradient id={badgeGradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="55%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <linearGradient id={sunGradId} x1="36" y1="12" x2="52" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${badgeGradId})`} />
        <circle cx="44" cy="20" r="7.5" fill={`url(#${sunGradId})`} />
        <path d="M13 45L26 23L34.5 35L40.5 27.5L51 45H13Z" fill="#FFFFFF" />
        <path d="M26 23L30 45H13L26 23Z" fill="#CCFBF1" />
        <path
          d="M12 49.5C19 46.5 26 46.5 33 49.5C40 52.5 46 51.5 52 48"
          stroke="#F97316"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`${current.text} font-extrabold tracking-tight font-display ${primaryText}`}>
          Trip<span className={accentText}>Nova</span>
        </span>
        {showTagline && (
          <span className={`${current.tag} font-bold tracking-[0.16em] uppercase mt-0.5 ${taglineText}`}>
            Holidays &amp; Tours
          </span>
        )}
      </span>
    </span>
  );
}
