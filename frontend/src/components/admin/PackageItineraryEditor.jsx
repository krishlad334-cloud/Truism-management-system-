export function PackageItineraryEditor({ itinerary, onAdd, onRemove, onChangeRow }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900 font-display">Day-by-Day Itinerary Builder</h3>
        <button
          type="button"
          onClick={onAdd}
          className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-1.5 text-xs font-extrabold text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
        >
          + Add Day
        </button>
      </div>

      {itinerary.map((row, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">Day</label>
            <input
              type="number"
              required
              min={1}
              max={30}
              value={row.day}
              onChange={(e) => onChangeRow(idx, 'day', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
              Stops (comma separated)
            </label>
            <input
              type="text"
              value={row.stopsText}
              onChange={(e) => onChangeRow(idx, 'stopsText', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
              Description
            </label>
            <input
              type="text"
              required
              value={row.description}
              onChange={(e) => onChangeRow(idx, 'description', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="w-full rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
