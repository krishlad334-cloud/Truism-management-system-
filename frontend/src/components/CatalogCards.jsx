import { Link } from 'react-router-dom';
import { formatDateOnly, formatINR } from '../utils/format';

export function DestinationCard({ destination }) {
  return (
    <Link
      to={`/destinations/${destination._id}`}
      className="group card-interactive flex flex-col rounded-3xl bg-white border border-slate-200/85 overflow-hidden shadow-sm hover:border-teal-300"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={destination.imageUrl}
          alt={destination.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />

        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full glass-dark border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
            {destination.state}
          </span>
          <span className="rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            {destination.country}
          </span>
        </div>

        <div className="absolute bottom-4 left-4 right-4 text-white">
          <h3 className="text-xl font-extrabold leading-tight font-display tracking-tight">
            {destination.name}
          </h3>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {destination.description}
        </p>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-teal-700 group-hover:text-teal-600 transition-colors">
            Explore destination packages
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition-all duration-300">
            <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PackageCard({ pkg }) {
  const bookableDepartures = (pkg.departures || []).filter((d) => d.isBookable);
  const nextBookable = bookableDepartures[0] || null;
  const lowSeats = nextBookable && nextBookable.remainingSeats > 0 && nextBookable.remainingSeats <= 5;
  const itineraryDays = Array.isArray(pkg.itinerary) ? pkg.itinerary.length : 0;
  const facilityCount = Array.isArray(pkg.facilities) ? pkg.facilities.length : 0;

  return (
    <Link
      to={`/packages/${pkg._id}`}
      className="group card-interactive flex flex-col rounded-3xl bg-white border border-slate-200/85 overflow-hidden shadow-sm hover:border-teal-300"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={pkg.imageUrl}
          alt={pkg.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-transparent" />

        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          {pkg.destination?.name ? (
            <span className="rounded-full glass-dark border border-white/15 px-3 py-1 text-[11px] font-bold tracking-wide text-white">
              {pkg.destination.name}
            </span>
          ) : (
            <span />
          )}

          {lowSeats ? (
            <span className="rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
              Only {nextBookable.remainingSeats} left
            </span>
          ) : (
            <span className="rounded-full bg-teal-500/90 backdrop-blur-md px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
              {pkg.nights}N · {pkg.days}D
            </span>
          )}
        </div>

        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-white">
          <div className="flex flex-wrap gap-1.5">
            {pkg.vehicle?.name && (
              <span className="rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {pkg.vehicle.name}
              </span>
            )}
            {itineraryDays > 0 && (
              <span className="rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {itineraryDays}-Day Route
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2 font-display leading-snug">
            {pkg.title}
          </h3>
          <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {pkg.description}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {nextBookable ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Next: {formatDateOnly(nextBookable.date)} ({nextBookable.remainingSeats} seats)
              </span>
            ) : (
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Inspect departures
              </span>
            )}
            {facilityCount > 0 && (
              <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {facilityCount} facilities
              </span>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Starting From
            </p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums font-display">
              {formatINR(pkg.pricePaise)}
              <span className="text-xs font-medium text-slate-500"> / person</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 group-hover:from-orange-600 group-hover:to-orange-700 transition-all">
            View Tour
            <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
