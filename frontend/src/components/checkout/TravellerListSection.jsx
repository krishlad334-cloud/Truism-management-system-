export function TravellerListSection({
  travellers,
  maxTravellers = 10,
  onAdd,
  onRemove,
  onUpdate,
}) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-extrabold text-white">
            2
          </span>
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            Traveller Manifest ({travellers.length}/{maxTravellers})
          </h2>
        </div>

        <button
          type="button"
          disabled={travellers.length >= maxTravellers}
          onClick={onAdd}
          className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-2 text-xs font-extrabold text-teal-700 hover:bg-teal-100 disabled:opacity-45 transition-colors cursor-pointer"
        >
          + Add Traveller
        </button>
      </div>

      <div className="space-y-3">
        {travellers.map((traveller, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-7">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Traveller {index + 1} Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={traveller.name}
                onChange={(e) => onUpdate(index, 'name', e.target.value)}
                placeholder="Full name as on ID"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Age
              </label>
              <input
                type="number"
                required
                min={0}
                max={120}
                value={traveller.age}
                onChange={(e) => onUpdate(index, 'age', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                disabled={travellers.length <= 1}
                onClick={() => onRemove(index)}
                className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40 transition-colors cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
