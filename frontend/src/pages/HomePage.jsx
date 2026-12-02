import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DestinationCard, PackageCard } from '../components/CatalogCards';
import { EmptyState, ErrorBanner, LoadingState } from '../components/Feedback';
import { RevealSection } from '../components/RevealSection';
import { AnimatedJourneyGraphic } from '../components/home/AnimatedJourneyGraphic';
import { HeroCarouselSection } from '../components/home/HeroCarouselSection';
import { LandingLoginSection } from '../components/home/LandingLoginSection';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';

const TRUST_ADVANTAGES = [
  {
    code: '01',
    title: 'Verified Highway Fleet',
    detail: 'Every package links cleanly to an active bus, tempo traveller, or touring car without overlaps.',
    accent: 'from-teal-500 to-cyan-500',
  },
  {
    code: '02',
    title: 'Atomic Departure Locks',
    detail: 'Concurrency-safe seat updates ensure every confirmed passenger seat is guaranteed in real time.',
    accent: 'from-orange-500 to-amber-500',
  },
  {
    code: '03',
    title: 'Transparent INR Pricing',
    detail: 'All package rates are stored cleanly in integer paise with zero unexpected fees at checkout.',
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    code: '04',
    title: 'Instant PDF Boarding Pass',
    detail: 'Download watermarked confirmation slips immediately and raise cancel/reschedule requests online.',
    accent: 'from-sky-500 to-indigo-500',
  },
];

export function HomePage() {
  const fetchHomeCatalog = useCallback(async () => {
    const [destRes, pkgRes] = await Promise.all([
      apiClient.get('/destinations', { params: { limit: 6 } }),
      apiClient.get('/packages', { params: { limit: 6 } }),
    ]);
    return {
      destinations: destRes.data.data.items || [],
      packages: pkgRes.data.data.items || [],
    };
  }, []);

  const { data, loading, error, reload } = useAsyncData(
    fetchHomeCatalog,
    'Unable to load catalog highlights'
  );

  const destinations = data?.destinations || [];
  const packages = data?.packages || [];

  return (
    <div>
      <HeroCarouselSection />

      {/* Overlapping Trust Pillar Bento Grid */}
      <div className="tn-container -mt-8 relative z-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST_ADVANTAGES.map((item, idx) => (
            <RevealSection key={item.code} delayMs={idx * 60}>
              <div className="h-full rounded-2xl bg-white border border-slate-200/90 p-5 shadow-lg shadow-slate-900/5 hover:-translate-y-1 hover:border-teal-300 transition-all duration-300">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${item.accent} text-xs font-extrabold text-white shadow-xs`}
                  >
                    {item.code}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    TripNova Std
                  </span>
                </div>
                <h2 className="text-sm font-extrabold text-slate-900 font-display">{item.title}</h2>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            </RevealSection>
          ))}
        </div>
      </div>

      {/* Main Catalog Sections */}
      <div className="tn-container py-14 space-y-16">
        {error && <ErrorBanner error={error} onRetry={reload} />}

        {/* Destinations Section */}
        <RevealSection>
          <section className="space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Signature Regions
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-display">
                  Curated Travel Destinations
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Alpine escapes, coastal retreats, and heritage lakes curated for seasonal departures.
                </p>
              </div>
              <Link
                to="/destinations"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-teal-300 hover:text-teal-700 transition-colors self-start sm:self-auto"
              >
                All Destinations <span>→</span>
              </Link>
            </div>

            {loading ? (
              <LoadingState variant="cards" count={3} />
            ) : destinations.length === 0 ? (
              <EmptyState
                title="No active destinations yet"
                description="Destinations added from the Admin Console will appear here automatically."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {destinations.map((dest) => (
                  <DestinationCard key={dest._id} destination={dest} />
                ))}
              </div>
            )}
          </section>
        </RevealSection>

        {/* Packages Section */}
        <RevealSection delayMs={60}>
          <section className="space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-700">
                  Fixed-Departure Deals
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-display">
                  Trending Tour Packages
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Complete itineraries paired with assigned coaches, seat availability, and transparent pricing.
                </p>
              </div>
              <Link
                to="/packages"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition-colors self-start sm:self-auto"
              >
                Browse All Tours <span>→</span>
              </Link>
            </div>

            {loading ? (
              <LoadingState variant="cards" count={3} />
            ) : packages.length === 0 ? (
              <EmptyState
                title="No packages available right now"
                description="Publish packages from the Admin Portal to populate the live tour storefront."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {packages.map((pkg) => (
                  <PackageCard key={pkg._id} pkg={pkg} />
                ))}
              </div>
            )}
          </section>
        </RevealSection>
      </div>

      {/* Interactive Animated Journey Map Architecture */}
      <AnimatedJourneyGraphic />

      {/* Direct Customer Login From Landing Page */}
      <LandingLoginSection />
    </div>
  );
}
