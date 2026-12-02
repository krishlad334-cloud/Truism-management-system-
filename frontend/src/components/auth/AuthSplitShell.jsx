import { Link } from 'react-router-dom';
import { BrandLogo } from '../BrandLogo';

export function AuthSplitShell({
  badge,
  headline,
  subtitle,
  image,
  imageAlt,
  highlights = [],
  children,
}) {
  return (
    <div className="min-h-screen w-full bg-white grid grid-cols-1 lg:grid-cols-12 overflow-x-clip">
      {/* Left Midnight Obsidian & Teal Full-Height Showcase */}
      <div className="lg:col-span-5 relative bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-8 sm:p-12 xl:p-14 flex flex-col justify-between gap-10 overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid opacity-20 pointer-events-none" aria-hidden="true" />

        <svg
          aria-hidden="true"
          viewBox="0 0 400 300"
          fill="none"
          className="pointer-events-none absolute -top-10 -right-12 w-72 h-72 opacity-30"
        >
          <circle cx="260" cy="95" r="78" stroke="#14B8A6" strokeWidth="1.5" strokeDasharray="6 6" />
          <path
            d="M20 250 C 110 140, 210 210, 360 70"
            stroke="#2DD4BF"
            strokeWidth="2.2"
            className="animate-dash-flow"
          />
          <circle cx="360" cy="70" r="6" fill="#F97316" />
        </svg>

        <div className="relative space-y-5">
          <Link to="/" className="inline-block">
            <BrandLogo variant="light" size="md" showTagline />
          </Link>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-300">
            {badge}
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight font-display">{headline}</h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">{subtitle}</p>
        </div>

        <div className="relative space-y-5">
          {image && (
            <div className="rounded-2xl overflow-hidden border border-white/15 shadow-lg aspect-[16/9] relative">
              <img
                src={image}
                alt={imageAlt || 'TripNova scenic travel'}
                className="h-full w-full object-cover animate-ken-burns"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/75 via-transparent to-transparent" />
            </div>
          )}

          {highlights.length > 0 && (
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
              {highlights.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/25 border border-teal-400/40 text-teal-300 font-extrabold text-[11px]">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right Full-Height Centered Form Panel */}
      <div className="lg:col-span-7 bg-[#FAF9F6] p-6 sm:p-12 xl:p-16 flex flex-col justify-center">
        <div className="w-full max-w-xl mx-auto space-y-6">
          <Link
            to="/"
            className="inline-flex items-center text-xs font-bold text-teal-700 hover:underline"
          >
            ← Back to Home
          </Link>
          <div className="rounded-3xl bg-white border border-slate-200/90 p-7 sm:p-9 shadow-xl shadow-slate-900/5 animate-scale-in">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
