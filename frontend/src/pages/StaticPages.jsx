import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-12 sm:py-14 border-b border-slate-800">
        <div className="tn-container space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
            About TripNova
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display">
            Modern Tour &amp; Travel Architecture
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            Connecting curated destinations, dedicated touring fleet, atomic seat reservations, and printable digital booking passes.
          </p>
        </div>
      </div>

      <div className="tn-container py-12 space-y-8">
        <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-9 shadow-sm space-y-6">
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            TripNova is a full-stack Tour &amp; Travel Management System engineered with two synchronized portals:
            an interactive storefront for holiday exploration and instant bookings, and a SaaS-style operations console for fleet, departures, and customer request management.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-xs font-extrabold text-white">
                01
              </span>
              <h2 className="mt-3.5 text-lg font-extrabold text-slate-900 font-display">
                Customer Experience
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Explore active destinations, filter tour packages by INR budget and days, lock departure seats atomically, download watermarked PDF booking slips, and submit cancellation or reschedule requests.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-xs font-extrabold text-teal-300">
                02
              </span>
              <h2 className="mt-3.5 text-lg font-extrabold text-slate-900 font-display">
                Admin TMS Console
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Manage destinations, assigned vehicles, curated multi-day itineraries, conflict-free departure batches, customer records, and atomic refund/reschedule request approvals.
              </p>
            </div>
          </div>

          <div>
            <Link
              to="/packages"
              className="inline-flex rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
            >
              Browse Tour Packages →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-12 sm:py-14 border-b border-slate-800">
        <div className="tn-container space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-200">
            Support Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display">Contact TripNova</h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            Demonstration support desk channels for holiday guidance, digital passes, and departure coordination.
          </p>
        </div>
      </div>

      <div className="tn-container py-12">
        <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-9 shadow-sm space-y-6">
          <p className="text-sm text-slate-600 leading-relaxed">
            Customers with an active reservation can submit cancellation or reschedule requests directly from their booking detail screen under{' '}
            <Link to="/account/bookings" className="font-bold text-teal-700 hover:underline">
              My Bookings
            </Link>.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">Demo Helpline</p>
              <p className="mt-2 text-base font-extrabold text-slate-900 font-display">+91 1800-000-0101</p>
              <p className="text-xs text-slate-500 mt-1">Mon–Sat, 9:30 AM – 6:30 PM IST</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">Support Desk</p>
              <p className="mt-2 text-base font-extrabold text-slate-900 font-display">support@tripnova.local</p>
              <p className="text-xs text-slate-500 mt-1">Simulated customer operations email</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">Operations Hub</p>
              <p className="mt-2 text-base font-extrabold text-slate-900 font-display">Bengaluru, Karnataka</p>
              <p className="text-xs text-slate-500 mt-1">Asia/Kolkata timezone standard</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-[#FAF9F6]">
      <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200/90 p-9 text-center shadow-lg space-y-4">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 border border-teal-200 text-2xl font-extrabold text-teal-700 font-display">
          404
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 font-display">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The page or tour link you requested does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="inline-flex rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
        >
          Return Home →
        </Link>
      </div>
    </div>
  );
}
