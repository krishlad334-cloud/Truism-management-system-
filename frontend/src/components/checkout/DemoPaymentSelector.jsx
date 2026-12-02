const PAYMENT_OPTIONS = [
  {
    id: 'upi',
    label: 'Demo UPI Gateway',
    placeholder: 'Simulated UPI handle: demo-traveller@upi (No credentials transmitted)',
  },
  {
    id: 'card',
    label: 'Demo Card Settlement',
    placeholder: 'Placeholder test card 4111 •••• •••• 0000 (Simulated only)',
  },
  {
    id: 'cash',
    label: 'Demo Boarding Counter',
    placeholder: 'Mark settlement at boarding pickup hub (Simulated only)',
  },
];

export function DemoPaymentSelector({ method, onChange }) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-extrabold text-white">
            4
          </span>
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            Demo Payment Method
          </h2>
        </div>
        <span className="rounded-full bg-orange-50 border border-orange-200 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-700">
          Simulated Only
        </span>
      </div>

      <div className="space-y-2.5">
        {PAYMENT_OPTIONS.map((option) => (
          <label
            key={option.id}
            className={`flex items-start gap-3.5 rounded-2xl border p-4 cursor-pointer transition-all ${
              method === option.id
                ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/15'
                : 'border-slate-200 bg-slate-50/70 hover:border-teal-300'
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={option.id}
              checked={method === option.id}
              onChange={() => onChange(option.id)}
              className="mt-1 accent-teal-600"
            />
            <div>
              <p className="text-sm font-extrabold text-slate-900 font-display">{option.label}</p>
              <p className="text-xs text-slate-600 mt-0.5">{option.placeholder}</p>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
