import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PackageCard } from '../components/CatalogCards';
import { EmptyState, ErrorBanner, LoadingState } from '../components/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';

export function DestinationDetailPage() {
  const { id } = useParams();

  const fetchDetail = useCallback(async () => {
    const [destRes, pkgRes] = await Promise.all([
      apiClient.get(`/destinations/${id}`),
      apiClient.get('/packages', { params: { destinationId: id, limit: 20 } }),
    ]);
    return {
      destination: destRes.data.data.destination,
      packages: pkgRes.data.data.items || [],
    };
  }, [id]);

  const { data, loading, error, reload } = useAsyncData(
    fetchDetail,
    'Unable to load destination details'
  );

  if (loading) return <LoadingState label="Loading destination highlights..." />;

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner error={error} onRetry={reload} />
        <Link to="/destinations" className="inline-block text-sm font-bold text-teal-700 hover:underline">
          ← Back to Destinations
        </Link>
      </div>
    );
  }

  if (!data?.destination) return null;
  const { destination, packages } = data;

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      {/* Immersive Editorial Destination Hero */}
      <section className="relative bg-[#0B1120] text-white overflow-hidden min-h-[360px] flex items-end">
        <img
          src={destination.imageUrl}
          alt={destination.name}
          className="absolute inset-0 h-full w-full object-cover animate-ken-burns opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0F172A]/65 to-[#0B1120]/30" />

        <div className="relative z-10 tn-container py-14 sm:py-20 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/destinations"
              className="inline-flex items-center gap-1 rounded-full glass-dark border border-white/20 px-3.5 py-1 text-xs font-bold text-teal-300 hover:bg-white/15 transition-colors"
            >
              ← All Destinations
            </Link>
            <span className="rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-teal-200">
              {destination.state}, {destination.country}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight">
            {destination.name}
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
            {destination.description}
          </p>
        </div>
      </section>

      <div className="tn-container py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
              Available Circuits
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display mt-0.5">
              Packages in {destination.name}
            </h2>
          </div>
          <Link
            to="/packages"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-teal-300 hover:text-teal-700 transition-colors self-start sm:self-auto"
          >
            Explore all packages →
          </Link>
        </div>

        {packages.length === 0 ? (
          <EmptyState
            title="No active packages for this destination"
            description="Check back soon or browse other active holiday regions."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
