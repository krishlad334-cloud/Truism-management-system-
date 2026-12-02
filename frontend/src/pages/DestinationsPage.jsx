import { useCallback, useState } from 'react';
import { DestinationCard } from '../components/CatalogCards';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
} from '../components/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';

export function DestinationsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const fetchDestinations = useCallback(async () => {
    const params = { page, limit: 9 };
    if (query.trim()) params.q = query.trim();
    const res = await apiClient.get('/destinations', { params });
    return res.data.data;
  }, [page, query]);

  const { data, loading, error, reload } = useAsyncData(
    fetchDestinations,
    'Failed to load destinations'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setQuery(searchInput);
  }

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      {/* Dark Slate & Teal Showcase Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-12 sm:py-14 border-b border-slate-800">
        <div
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative tn-container flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
              Destination Directory
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
              All Tour Destinations
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Explore scenic states and heritage hubs powered by verified departures and assigned touring fleet.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="glass-panel rounded-2xl p-2 flex gap-2 w-full lg:w-[420px] shadow-xl border border-white/50 text-slate-900"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search destination or state..."
              className="flex-1 rounded-xl bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:border-teal-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2 text-xs font-extrabold text-white hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      <div className="tn-container py-10 space-y-8">
        {query && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-4 py-3 text-xs">
            <span className="text-slate-600">
              Showing destinations matching <strong className="text-slate-900">&ldquo;{query}&rdquo;</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setQuery('');
                setPage(1);
              }}
              className="font-bold text-teal-700 hover:underline cursor-pointer"
            >
              Clear filter
            </button>
          </div>
        )}

        {error && <ErrorBanner error={error} onRetry={reload} />}

        {loading ? (
          <LoadingState variant="cards" count={6} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No destinations found"
            description="Try a different keyword or clear your search filter."
            action={
              query ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setQuery('');
                    setPage(1);
                  }}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  Clear Search
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {items.map((dest) => (
                <DestinationCard key={dest._id} destination={dest} />
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={(next) => setPage(next)} />
          </>
        )}
      </div>
    </div>
  );
}
