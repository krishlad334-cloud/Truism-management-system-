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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />

        <div className="absolute bottom-4 left-5 right-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
            {destination.state} · {destination.country}
          </p>
          <h3 className="text-xl font-extrabold leading-tight font-display tracking-tight mt-0.5">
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
          <span className="text-sm font-bold text-teal-700 transition-transform duration-300 group-hover:translate-x-1">
            →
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
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

        <div className="absolute bottom-4 left-5 right-5 text-white flex items-end justify-between gap-2">
          <div>
            {pkg.destination?.name && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                {pkg.destination.name}
              </p>
            )}
            <p className="text-xs font-bold text-slate-100 mt-0.5">
              {pkg.nights} Nights / {pkg.days} Days
              {pkg.vehicle?.name ? ` · ${pkg.vehicle.name}` : ''}
            </p>
          </div>
          {itineraryDays > 0 && (
            <span className="text-[11px] font-bold text-slate-300 shrink-0">
              {itineraryDays}-Day Route
            </span>
          )}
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

          <p className="mt-3 text-xs font-semibold">
            {nextBookable ? (
              <span className={lowSeats ? 'text-orange-600 font-bold' : 'text-teal-700'}>
                Next departure: {formatDateOnly(nextBookable.date)} ({nextBookable.remainingSeats} seats left)
              </span>
            ) : (
              <span className="text-amber-700">Inspect upcoming departure dates</span>
            )}
          </p>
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
