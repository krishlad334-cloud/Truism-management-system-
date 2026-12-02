import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageCard } from '../components/CatalogCards';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  Pagination,
} from '../components/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';
import { rupeesToPaise } from '../utils/format';

const BUDGET_PRESETS = [
  { label: 'Any Budget', min: '', max: '' },
  { label: 'Under ₹15,000', min: '', max: '15000' },
  { label: '₹15k – ₹30k', min: '15000', max: '30000' },
  { label: '₹30,000+', min: '30000', max: '' },
];

export function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [destinations, setDestinations] = useState([]);

  const [qInput, setQInput] = useState(searchParams.get('q') || '');
  const [destInput, setDestInput] = useState(searchParams.get('destinationId') || '');
  const [minInrInput, setMinInrInput] = useState(searchParams.get('minInr') || '');
  const [maxInrInput, setMaxInrInput] = useState(searchParams.get('maxInr') || '');
  const [daysInput, setDaysInput] = useState(searchParams.get('days') || '');

  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);

  useEffect(() => {
    apiClient
      .get('/destinations', { params: { limit: 50 } })
      .then((res) => setDestinations(res.data.data.items || []))
      .catch(() => {});
  }, []);

  const fetchPackages = useCallback(async () => {
    const params = { page: currentPage, limit: 9 };
    const q = searchParams.get('q');
    const destinationId = searchParams.get('destinationId');
    const minInr = searchParams.get('minInr');
    const maxInr = searchParams.get('maxInr');
    const days = searchParams.get('days');

    if (q) params.q = q;
    if (destinationId) params.destinationId = destinationId;
    if (minInr && Number(minInr) >= 0) params.minPrice = Math.round(Number(minInr) * 100);
    if (maxInr && Number(maxInr) > 0) params.maxPrice = rupeesToPaise(maxInr);
    if (days) params.days = Number(days);

    const res = await apiClient.get('/packages', { params });
    return res.data.data;
  }, [currentPage, searchParams]);

  const { data, loading, error, reload } = useAsyncData(
    fetchPackages,
    'Failed to load tour packages'
  );

  const items = data?.items || [];
  const pagination = data?.pagination || null;

  function applyFilters(e) {
    e.preventDefault();
    const next = new URLSearchParams();
    if (qInput.trim()) next.set('q', qInput.trim());
    if (destInput) next.set('destinationId', destInput);
    if (minInrInput.trim()) next.set('minInr', minInrInput.trim());
    if (maxInrInput.trim()) next.set('maxInr', maxInrInput.trim());
    if (daysInput) next.set('days', daysInput);
    next.set('page', '1');
    setSearchParams(next);
  }

  function applyBudgetPreset(min, max) {
    setMinInrInput(min);
    setMaxInrInput(max);
    const next = new URLSearchParams(searchParams);
    if (min) next.set('minInr', min);
    else next.delete('minInr');
    if (max) next.set('maxInr', max);
    else next.delete('maxInr');
    next.set('page', '1');
    setSearchParams(next);
  }

  function resetFilters() {
    setQInput('');
    setDestInput('');
    setMinInrInput('');
    setMaxInrInput('');
    setDaysInput('');
    setSearchParams({});
  }

  function handlePageChange(nextPage) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  }

  const activeMin = searchParams.get('minInr') || '';
  const activeMax = searchParams.get('maxInr') || '';

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      {/* Dark Slate & Teal Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-12 border-b border-slate-800">
        <div
          className="pointer-events-none absolute -top-20 right-10 h-64 w-64 rounded-full bg-teal-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative tn-container space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
            Tour Explorer
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
            Find Your Curated Tour Package
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Filter active multi-day itineraries by destination, INR budget brackets, and exact trip length.
          </p>
        </div>
      </div>

      <div className="tn-container -mt-6 relative z-10 pb-12 space-y-8">
        {/* Elevated Frosted Filter Card */}
        <form
          onSubmit={applyFilters}
          className="rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-xl shadow-slate-900/5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3">
              <label htmlFor="pkg-q" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Keyword
              </label>
              <input
                id="pkg-q"
                type="text"
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Title or destination..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="pkg-dest" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Destination
              </label>
              <select
                id="pkg-dest"
                value={destInput}
                onChange={(e) => setDestInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none"
              >
                <option value="">All Destinations</option>
                {destinations.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.state})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="pkg-min" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Min Price (INR)
              </label>
              <input
                id="pkg-min"
                type="number"
                min="0"
                value={minInrInput}
                onChange={(e) => setMinInrInput(e.target.value)}
                placeholder="e.g. 5000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="pkg-max" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Max Price (INR)
              </label>
              <input
                id="pkg-max"
                type="number"
                min="0"
                value={maxInrInput}
                onChange={(e) => setMaxInrInput(e.target.value)}
                placeholder="e.g. 25000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="pkg-days" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Max Days
              </label>
              <input
                id="pkg-days"
                type="number"
                min="1"
                max="30"
                value={daysInput}
                onChange={(e) => setDaysInput(e.target.value)}
                placeholder="Any"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Budget Presets & Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Quick Budget:
              </span>
              {BUDGET_PRESETS.map((preset) => {
                const isSelected = activeMin === preset.min && activeMax === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyBudgetPreset(preset.min, preset.max)}
                    className={`rounded-full px-3 py-1 text-xs font-bold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </form>

        {error && <ErrorBanner error={error} onRetry={reload} />}

        {loading ? (
          <LoadingState variant="cards" count={6} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No packages match these filters"
            description="Adjust your price range, duration, or search keyword to discover more departures."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white cursor-pointer"
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {items.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={handlePageChange} />
          </>
        )}
      </div>
    </div>
  );
}
