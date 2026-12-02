import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState } from '../components/Feedback';
import { useAuth } from '../context/useAuth';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient } from '../services/api';
import { formatDateOnly, formatINR } from '../utils/format';

export function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [selectedDepartureId, setSelectedDepartureId] = useState('');

  const fetchPackage = useCallback(async () => {
    const res = await apiClient.get(`/packages/${id}`);
    return res.data.data.package;
  }, [id]);

  const { data: pkg, loading, error, reload } = useAsyncData(
    fetchPackage,
    'Unable to load tour package'
  );

  const bookableDepartures = useMemo(
    () => (pkg?.departures || []).filter((d) => d.isBookable),
    [pkg]
  );

  const activeDepartureId = useMemo(() => {
    if (selectedDepartureId && bookableDepartures.some((d) => d._id === selectedDepartureId)) {
      return selectedDepartureId;
    }
    return bookableDepartures[0]?._id || '';
  }, [bookableDepartures, selectedDepartureId]);

  const selectedDep = (pkg?.departures || []).find((d) => d._id === activeDepartureId);

  if (loading) return <LoadingState label="Loading curated itinerary and departures..." />;

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner error={error} onRetry={reload} />
        <Link to="/packages" className="inline-block text-sm font-bold text-teal-700 hover:underline">
          ← Back to Packages
        </Link>
      </div>
    );
  }

  if (!pkg) return null;

  function handleBookNow() {
    const query = activeDepartureId ? `?departureId=${activeDepartureId}` : '';
    navigate(`/checkout/${pkg._id}${query}`);
  }

  const sortedItinerary = [...(pkg.itinerary || [])].sort((a, b) => a.day - b.day);

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh] py-6 sm:py-8">
      <div className="tn-container space-y-6">
        {/* Clean Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
            <Link to="/" className="hover:text-teal-700 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/packages" className="hover:text-teal-700 transition-colors">Packages</Link>
            {pkg.destination?._id && (
              <>
                <span>/</span>
                <Link
                  to={`/destinations/${pkg.destination._id}`}
                  className="hover:text-teal-700 transition-colors"
                >
                  {pkg.destination.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-slate-900 font-bold truncate max-w-[240px]">{pkg.title}</span>
          </nav>

          {/* Section Quick-Jump Anchor Pills */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold">
            <a href="#overview" className="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700 hover:border-teal-300 hover:text-teal-700">
              Overview
            </a>
            <a href="#transport" className="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700 hover:border-teal-300 hover:text-teal-700">
              Fleet &amp; Pickups
            </a>
            <a href="#itinerary" className="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700 hover:border-teal-300 hover:text-teal-700">
              Itinerary ({sortedItinerary.length}D)
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Content Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Hero Visual Card */}
            <section
              id="overview"
              className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm animate-fade-up"
            >
              <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                <img
                  src={pkg.imageUrl}
                  alt={pkg.title}
                  className="h-full w-full object-cover animate-ken-burns"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                  {pkg.destination?.name && (
                    <span className="rounded-full glass-dark border border-white/20 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-teal-200">
                      {pkg.destination.name}, {pkg.destination.state}
                    </span>
                  )}
                  <span className="rounded-full bg-orange-500 px-3.5 py-1 text-xs font-extrabold text-white shadow-sm">
                    {pkg.nights} Nights · {pkg.days} Days
                  </span>
                </div>

                <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                  <h1 className="text-2xl sm:text-4xl font-extrabold font-display leading-tight">
                    {pkg.title}
                  </h1>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {pkg.description}
                </p>

                {pkg.facilities?.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                      Included Facilities
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {pkg.facilities.map((fac) => (
                        <div
                          key={fac}
                          className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-bold text-slate-800"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[10px] text-white font-extrabold">
                            ✓
                          </span>
                          <span>{fac}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Fleet & Pickups Card */}
            <section
              id="transport"
              className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-5 animate-fade-up-delay-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                    Logistics &amp; Boarding
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 font-display">
                    Assigned Fleet &amp; Pickup Points
                  </h2>
                </div>
              </div>

              {pkg.vehicle?.name && (
                <div className="rounded-2xl bg-[#0B1120] text-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-bold text-teal-300">
                      Assigned Vehicle
                    </p>
                    <p className="text-base font-extrabold font-display mt-0.5">{pkg.vehicle.name}</p>
                    <p className="text-xs text-slate-400 capitalize">{pkg.vehicle.type} Class</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                      Lead Driver
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">{pkg.vehicle.driverName}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                      Fleet Status
                    </p>
                    <p className="text-xs font-bold text-emerald-400 mt-0.5">
                      Verified &amp; Overlap-Protected
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                  Available Boarding Hubs
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(pkg.pickupPoints || []).map((pt) => (
                    <span
                      key={pt}
                      className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200/80 px-3.5 py-1.5 text-xs font-bold text-orange-800"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
                      {pt}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Visual Day-by-Day Vertical Timeline Itinerary */}
            <section
              id="itinerary"
              className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6 animate-fade-up-delay-2"
            >
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Day-by-Day Schedule
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-display mt-0.5">
                  Complete Route Itinerary
                </h2>
              </div>

              {sortedItinerary.length === 0 ? (
                <p className="text-sm text-slate-500">Itinerary schedule will be updated soon.</p>
              ) : (
                <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[18px] before:top-4 before:bottom-4 before:w-0.5 before:bg-gradient-to-b before:from-teal-500 before:via-cyan-400 before:to-orange-400">
                  {sortedItinerary.map((item) => (
                    <div key={item.day} className="relative flex gap-4">
                      <div className="relative z-10 -ml-6 shrink-0 h-9 w-9 rounded-full bg-[#0B1120] border-2 border-teal-400 text-teal-300 flex items-center justify-center text-xs font-extrabold shadow-sm">
                        D{item.day}
                      </div>

                      <div className="flex-1 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 space-y-2.5 hover:border-teal-300 transition-colors">
                        {item.stops?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.stops.map((stop) => (
                              <span
                                key={stop}
                                className="rounded-lg bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 shadow-2xs"
                              >
                                {stop}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sticky Conversion Sidebar */}
          <aside className="lg:col-span-4 rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xl shadow-slate-900/5 space-y-5 lg:sticky lg:top-24 animate-fade-up-delay-1">
            <div className="pb-4 border-b border-slate-100 flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Tour Fare Per Person
                </p>
                <p className="text-3xl font-extrabold text-slate-900 tabular-nums font-display mt-1">
                  {formatINR(pkg.pricePaise)}
                </p>
              </div>
              <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-extrabold text-teal-700">
                All Taxes Included
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-slate-900 font-display">
                  Select Departure Date
                </h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {bookableDepartures.length} open
                </span>
              </div>

              {(!pkg.departures || pkg.departures.length === 0) ? (
                <p className="text-xs text-slate-500">No departure batches scheduled yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {pkg.departures.map((dep) => {
                    const selected = activeDepartureId === dep._id;
                    const fillPct =
                      dep.capacity > 0
                        ? Math.max(0, Math.min(100, Math.round((dep.remainingSeats / dep.capacity) * 100)))
                        : 0;
                    const scarce = dep.isBookable && dep.remainingSeats <= 5;

                    return (
                      <button
                        key={dep._id}
                        type="button"
                        disabled={!dep.isBookable}
                        onClick={() => setSelectedDepartureId(dep._id)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                          !dep.isBookable
                            ? 'bg-slate-50 border-slate-200 text-slate-400'
                            : selected
                              ? 'bg-teal-50/80 border-teal-500 ring-2 ring-teal-500/20'
                              : 'bg-white border-slate-200 hover:border-teal-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-slate-900 font-display">
                              {formatDateOnly(dep.date)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Total Coach Capacity: {dep.capacity}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                              !dep.isBookable
                                ? 'bg-slate-200/70 text-slate-500'
                                : scarce
                                  ? 'bg-orange-100 text-orange-700 border border-orange-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {dep.isBookable
                              ? `${dep.remainingSeats} seats left`
                              : dep.remainingSeats === 0
                                ? 'Sold Out'
                                : 'Past Date'}
                          </span>
                        </div>

                        {dep.isBookable && (
                          <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                scarce ? 'bg-orange-500' : 'bg-teal-500'
                              }`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedDep && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold">Selected Batch:</span>
                  <span className="font-extrabold text-slate-900">{formatDateOnly(selectedDep.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Remaining Seats:</span>
                  <span className="font-extrabold text-teal-700">{selectedDep.remainingSeats}</span>
                </div>
                {pkg.vehicle?.name && (
                  <div className="flex justify-between">
                    <span className="font-semibold">Fleet:</span>
                    <span className="font-bold text-slate-900 truncate max-w-[160px]">{pkg.vehicle.name}</span>
                  </div>
                )}
              </div>
            )}

            {isAdmin ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-900">
                Signed in as Admin. Switch to a customer account to complete bookings.
              </div>
            ) : (
              <button
                type="button"
                disabled={bookableDepartures.length === 0 || !activeDepartureId}
                onClick={handleBookNow}
                className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
              >
                {bookableDepartures.length === 0 ? 'No Bookable Departures' : 'Reserve Seats & Checkout →'}
              </button>
            )}

            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                Instant PDF Slip
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                Atomic Seat Lock
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
