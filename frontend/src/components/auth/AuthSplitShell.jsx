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
    <div className="min-h-[82vh] bg-[#FAF9F6] py-8 sm:py-12 relative overflow-hidden">
      {/* Subtle Ambient Background Blobs */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-orange-400/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative tn-container">
        <div className="max-w-[1360px] mx-auto animate-scale-in rounded-3xl bg-white border border-slate-200/90 shadow-2xl shadow-slate-900/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Midnight Obsidian & Teal Showcase Panel */}
          <div className="lg:col-span-5 relative bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white p-7 sm:p-9 flex flex-col justify-between gap-8 overflow-hidden">
            <div className="absolute inset-0 bg-dot-grid opacity-20 pointer-events-none" aria-hidden="true" />

            {/* Animated Route Arc SVG */}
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
              <BrandLogo variant="light" size="md" showTagline />
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
                <span className="h-2 w-2 rounded-full bg-orange-400 animate-pulse" />
                {badge}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight font-display">{headline}</h1>
              <p className="text-sm text-slate-300 leading-relaxed">{subtitle}</p>
            </div>

            <div className="relative space-y-4">
              {image && (
                <div className="rounded-2xl overflow-hidden border border-white/15 shadow-lg aspect-[16/9] relative">
                  <img
                    src={image}
                    alt={imageAlt || 'TripNova scenic travel'}
                    className="h-full w-full object-cover animate-ken-burns"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/85 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 rounded-full glass-dark border border-white/20 px-3 py-1 text-[11px] font-bold text-teal-200">
                    Verified Departures &amp; Fleet
                  </span>
                </div>
              )}

              {highlights.length > 0 && (
                <ul className="space-y-2.5 text-xs text-slate-200">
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

          {/* Right Form Container */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-11 flex flex-col justify-center bg-white">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
