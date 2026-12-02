import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const HERO_SLIDES = [
  {
    id: 'alpine-rail',
    image: '/images/hero-alpine.jpg',
    alt: 'Panoramic snow-capped mountain peaks, turquoise lake, and scenic mountain train',
    badge: 'Trending Theme · Alpine Rail & Valley Passes',
    headline: 'Curated Journeys Crafted for Effortless Exploration',
    subtitle:
      'Discover alpine panoramas, sunlit coastlines, and heritage lake circuits with verified highway fleet, fixed departures, and transparent INR fares.',
    highlightStat: 'Fixed Departures',
    highlightSub: 'Live remaining seats per date',
  },
  {
    id: 'coastal-sun',
    image: '/images/dest-coastal-bay.jpg',
    alt: 'Palm-fringed turquoise bay and sunlit coastal cliffs at golden hour',
    badge: 'Coastal Circuits · Sun & Turquoise Bays',
    headline: 'Golden-Hour Coastlines & Seamless Transfers',
    subtitle:
      'Book seaside itineraries backed by dedicated tourist coaches, day-by-day route stops, and instant digital booking passes.',
    highlightStat: 'Verified Fleet',
    highlightSub: 'Assigned vehicles per package',
  },
  {
    id: 'heritage-royal',
    image: '/images/dest-heritage-lake.jpg',
    alt: 'Golden-hour sandstone heritage palace reflected on calm lake waters',
    badge: 'Cultural Signature · Royal Heritage Trails',
    headline: 'Timeless Palaces, Lakes & Guided Day Stops',
    subtitle:
      'Immerse in storied lakefront forts and curated local culture with atomic seat reservation and zero hidden charges.',
    highlightStat: 'Instant PDF Pass',
    highlightSub: 'Download slip after checkout',
  },
];

export function HeroCarouselSection() {
  const navigate = useNavigate();
  const [heroIndex, setHeroIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [daysFilter, setDaysFilter] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const currentHero = HERO_SLIDES[heroIndex];

  function handleSearchSubmit(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (daysFilter) params.set('days', daysFilter);
    const qs = params.toString();
    navigate(qs ? `/packages?${qs}` : '/packages');
  }

  return (
    <section className="relative overflow-hidden bg-[#0B1120] text-white min-h-[580px] sm:min-h-[630px] flex items-center">
      {/* Stacked Cross-Fade Ken Burns Photos */}
      {HERO_SLIDES.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.alt}
          className={`absolute inset-0 h-full w-full object-cover animate-ken-burns transition-opacity duration-1000 ${
            idx === heroIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      ))}

      {/* Atmospheric Multi-Stop Obsidian Vignette */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B1120]/95 via-[#0F172A]/75 to-[#0B1120]/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-[#0B1120]/50" />

      {/* Subtle Glow Orbs */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl animate-pulse-soft"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl animate-pulse-soft"
        aria-hidden="true"
      />

      <div className="relative z-10 tn-container py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
          {/* Left Hero Story & Single Unified Search Bar */}
          <div className="lg:col-span-8 space-y-6">
            <div className="animate-fade-up inline-flex items-center gap-2.5 rounded-full glass-dark border border-teal-400/30 px-4 py-1.5 text-xs font-bold tracking-wide text-teal-200 shadow-lg">
              <span className="h-2 w-2 rounded-full bg-orange-400 animate-ping" />
              <span>{currentHero.badge}</span>
            </div>

            <h1
              key={currentHero.id}
              className="animate-fade-up text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] font-display text-white max-w-4xl"
            >
              {currentHero.headline}
            </h1>

            <p className="animate-fade-up-delay-1 text-sm sm:text-lg text-slate-200/95 max-w-3xl leading-relaxed">
              {currentHero.subtitle}
            </p>

            {/* Single Clean Frosted Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="animate-fade-up-delay-2 glass-panel rounded-3xl sm:rounded-2xl p-2.5 sm:p-3 shadow-2xl shadow-slate-950/50 border border-white/60 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-slate-900"
            >
              <div className="sm:col-span-6 flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 border border-slate-200/80 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/20">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-teal-600 shrink-0">
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="m20 20-3.5-3.5" />
                </svg>
                <div className="min-w-0 flex-1">
                  <label htmlFor="hero-search" className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Destination or Tour
                  </label>
                  <input
                    id="hero-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Alpine valley, coastal bay, heritage..."
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-3 flex items-center rounded-xl bg-white px-3.5 py-2.5 border border-slate-200/80 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/20">
                <div className="w-full">
                  <label htmlFor="hero-days" className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Duration
                  </label>
                  <select
                    id="hero-days"
                    value={daysFilter}
                    onChange={(e) => setDaysFilter(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
                  >
                    <option value="">Any duration</option>
                    <option value="3">Up to 3 days</option>
                    <option value="5">Up to 5 days</option>
                    <option value="7">Up to 7 days</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="h-full w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-500/30 hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
                >
                  Search Tours →
                </button>
              </div>
            </form>
          </div>

          {/* Right Animated Floating Visual Telemetry Showcase */}
          <div className="hidden lg:flex lg:col-span-4 justify-end">
            <div className="w-full max-w-md space-y-4 animate-float-slow">
              <div className="rounded-3xl glass-dark border border-white/15 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-teal-300">
                    TripNova Telemetry
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Live Inventory
                  </span>
                </div>

                <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
                  <p className="text-xs font-semibold text-slate-400">Featured Advantage</p>
                  <p className="mt-1 text-lg font-extrabold text-white font-display">
                    {currentHero.highlightStat}
                  </p>
                  <p className="mt-0.5 text-xs text-teal-200/80">{currentHero.highlightSub}</p>
                </div>

                <div className="space-y-2">
                  {HERO_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      className={`w-full text-left rounded-xl p-2.5 border transition-all cursor-pointer ${
                        idx === heroIndex
                          ? 'bg-teal-500/20 border-teal-400/50 text-white'
                          : 'bg-slate-900/40 border-white/10 text-slate-400 hover:text-white hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="truncate">{slide.highlightStat}</span>
                        <span className="text-[10px] text-teal-300">0{idx + 1}</span>
                      </div>
                      {idx === heroIndex && (
                        <div className="mt-2 h-1 w-full rounded-full bg-slate-700 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-teal-400 to-orange-400 hero-progress-bar" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Slide Dots */}
        <div className="mt-8 flex lg:hidden items-center justify-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Select hero slide ${idx + 1}`}
              onClick={() => setHeroIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === heroIndex ? 'w-8 bg-orange-500' : 'w-2.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
