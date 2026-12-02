import { useState } from 'react';

const DEFAULT_FAQS = [
  {
    q: 'How are seats reserved when multiple travellers book the same date?',
    a: 'Every checkout performs an atomic transaction check against the selected departure capacity so seats are locked immediately without overbooking.',
  },
  {
    q: 'Can I cancel or change my departure date after booking?',
    a: 'Yes. For upcoming confirmed trips, open My Bookings → Manage Booking to submit a cancellation or reschedule request for alternate dates with open seats.',
  },
  {
    q: 'Are vehicles and drivers assigned ahead of departure?',
    a: 'Every package pairs directly with a verified fleet vehicle whose schedule is protected against overlapping departure windows.',
  },
  {
    q: 'What is required at the pickup hub before boarding?',
    a: 'Keep your downloaded PDF Booking Slip ready alongside a valid government photo ID matching the primary contact or traveller name.',
  },
];

export function FaqAccordion({ items = DEFAULT_FAQS, title = 'Travel Policies & FAQ' }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-display">{title}</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Clear operational rules on seat locks, schedule changes, and boarding passes.
        </p>
      </div>

      <div className="divide-y divide-slate-200/80 border-t border-slate-200/80">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="py-3.5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer group"
              >
                <span className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  {item.q}
                </span>
                <span className="shrink-0 text-lg font-bold text-teal-700 leading-none">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
              {isOpen && (
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed pr-6 animate-fade-up">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
