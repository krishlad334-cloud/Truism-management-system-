import { useState } from 'react';
import { RevealSection } from '../RevealSection';

const JOURNEY_STEPS = [
  {
    id: 'discover',
    step: '01',
    title: 'Curated Multi-Day Discovery',
    summary: 'Filter destinations, nightly stays, day-by-day sightseeing stops, and exact INR fares.',
    metric: 'Rich Day-by-Day Stops',
  },
  {
    id: 'departure',
    step: '02',
    title: 'Real Departure & Fleet Match',
    summary: 'Inspect bookable dates with live seat counts and conflict-free assigned tourist fleet.',
    metric: 'Assigned Coaches & Cars',
  },
  {
    id: 'checkout',
    step: '03',
    title: 'Atomic Seat Lock Checkout',
    summary: 'Enter up to 10 travellers, pick departure city points, and confirm with idempotent safety.',
    metric: 'Concurrency Protected',
  },
  {
    id: 'slip',
    step: '04',
    title: 'PDF Slip & Online Requests',
    summary: 'Download branded printable PDF confirmation passes and manage cancellations or date swaps.',
    metric: 'Instant PDF Pass',
  },
];

export function AnimatedJourneyGraphic() {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const activeStep = JOURNEY_STEPS[activeStepIdx];

  return (
    <section className="py-16 sm:py-22 bg-white border-y border-slate-200/80 overflow-hidden">
      <div className="tn-container">
        <RevealSection>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 font-display">
                From Inspiration to Boarding Pass in 4 Steps
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              Click any step or waypoint below to inspect how each tour flows from catalog discovery to instant confirmation pass.
            </p>
          </div>
        </RevealSection>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <RevealSection className="lg:col-span-6">
            <div className="relative rounded-3xl bg-[#0B1120] border border-slate-800 p-6 sm:p-8 text-white shadow-2xl overflow-hidden">
              <div className="relative flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-300">
                    Step {activeStep.step} · {activeStep.metric}
                  </p>
                  <h3 className="text-xl font-extrabold font-display mt-0.5">{activeStep.title}</h3>
                </div>
              </div>

              <div className="relative my-3">
                <svg
                  viewBox="0 0 520 230"
                  className="w-full h-auto drop-shadow-sm"
                  role="img"
                  aria-label="Animated tour journey diagram showing route stops"
                >
                  <defs>
                    <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#14B8A6" />
                      <stop offset="50%" stopColor="#06B6D4" />
                      <stop offset="100%" stopColor="#F97316" />
                    </linearGradient>
                  </defs>

                  <circle cx="425" cy="52" r="24" fill="#F97316" fillOpacity="0.16" className="animate-pulse-soft" />
                  <circle cx="425" cy="52" r="12" fill="#F97316" />

                  <path
                    d="M25 182L95 112L155 152L225 84L300 148L365 115L475 182H25Z"
                    fill="#1E293B"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />

                  <path
                    d="M52 162 C 135 55, 225 190, 290 94 C 345 18, 410 132, 466 86"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M52 162 C 135 55, 225 190, 290 94 C 345 18, 410 132, 466 86"
                    fill="none"
                    stroke="url(#routeGrad)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="animate-dash-flow"
                  />

                  {[
                    { cx: 52, cy: 162, label: 'Search' },
                    { cx: 180, cy: 122, label: 'Dates' },
                    { cx: 290, cy: 94, label: 'Seats' },
                    { cx: 466, cy: 86, label: 'PDF Slip' },
                  ].map((node, idx) => {
                    const isActive = idx === activeStepIdx;
                    return (
                      <g
                        key={node.label}
                        className="cursor-pointer"
                        onClick={() => setActiveStepIdx(idx)}
                      >
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={isActive ? 17 : 10}
                          fill={isActive ? '#14B8A6' : '#334155'}
                          fillOpacity={isActive ? 0.35 : 0.45}
                        />
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={isActive ? 8 : 6}
                          fill={isActive ? '#F97316' : '#0D9488'}
                          stroke="#FFFFFF"
                          strokeWidth="2.2"
                        />
                        <text
                          x={node.cx}
                          y={node.cy + 26}
                          textAnchor="middle"
                          fill={isActive ? '#5EEAD4' : '#94A3B8'}
                          fontSize="11"
                          fontWeight="700"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="relative rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {activeStep.summary}
                </p>
              </div>
            </div>
          </RevealSection>

          <RevealSection className="lg:col-span-6 space-y-3" delayMs={100}>
            {JOURNEY_STEPS.map((item, idx) => {
              const active = idx === activeStepIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveStepIdx(idx)}
                  className={`w-full text-left rounded-2xl border p-5 transition-all duration-300 cursor-pointer ${
                    active
                      ? 'bg-teal-50/70 border-teal-500 shadow-lg shadow-teal-900/5 translate-x-1'
                      : 'bg-white border-slate-200 hover:border-teal-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition-colors ${
                        active
                          ? 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 font-display">{item.title}</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.summary}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </RevealSection>
        </div>
      </div>
    </section>
  );
}
