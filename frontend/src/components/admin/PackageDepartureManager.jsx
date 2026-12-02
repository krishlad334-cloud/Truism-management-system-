import { useState } from 'react';
import { apiClient, extractApiError } from '../../services/api';
import { formatDateOnly } from '../../utils/format';
import { ErrorBanner } from '../Feedback';

export function InitialDeparturesEditor({ departures, onAdd, onRemove, onChangeRow }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900 font-display">Initial Future Departures</h3>
        <button
          type="button"
          onClick={onAdd}
          className="rounded-xl bg-teal-50 border border-teal-200 px-3.5 py-1.5 text-xs font-extrabold text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
        >
          + Add Departure
        </button>
      </div>
      {departures.map((dep, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
              Departure Date (YYYY-MM-DD)
            </label>
            <input
              type="date"
              required
              value={dep.date}
              onChange={(e) => onChangeRow(idx, 'date', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
              Capacity
            </label>
            <input
              type="number"
              required
              min={1}
              max={60}
              value={dep.capacity}
              onChange={(e) => onChangeRow(idx, 'capacity', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="w-full rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PackageDepartureManager({ packageId, departures, onUpdated }) {
  const [newDep, setNewDep] = useState({ date: '', capacity: 12 });
  const [capacityDrafts, setCapacityDrafts] = useState(() => {
    const drafts = {};
    for (const dep of departures || []) {
      drafts[dep._id] = dep.capacity;
    }
    return drafts;
  });
  const [depError, setDepError] = useState(null);
  const [depBusy, setDepBusy] = useState(false);

  function syncDrafts(nextDepartures) {
    const drafts = {};
    for (const d of nextDepartures) {
      drafts[d._id] = d.capacity;
    }
    setCapacityDrafts(drafts);
    onUpdated(nextDepartures);
  }

  async function handleAddDeparture(e) {
    e.preventDefault();
    setDepError(null);
    setDepBusy(true);
    try {
      const res = await apiClient.post(`/admin/packages/${packageId}/departures`, {
        date: newDep.date,
        capacity: Number(newDep.capacity),
      });
      syncDrafts(res.data.data.package.departures || []);
      setNewDep({ date: '', capacity: 12 });
    } catch (err) {
      setDepError(extractApiError(err, 'Unable to add departure'));
    } finally {
      setDepBusy(false);
    }
  }

  async function handleUpdateCapacity(depId) {
    setDepError(null);
    setDepBusy(true);
    try {
      const res = await apiClient.patch(
        `/admin/packages/${packageId}/departures/${depId}`,
        { capacity: Number(capacityDrafts[depId]) }
      );
      syncDrafts(res.data.data.package.departures || []);
    } catch (err) {
      setDepError(extractApiError(err, 'Unable to update departure capacity'));
    } finally {
      setDepBusy(false);
    }
  }

  async function handleDeleteDeparture(depId) {
    if (!window.confirm('Remove this departure date?')) return;
    setDepError(null);
    setDepBusy(true);
    try {
      const res = await apiClient.delete(
        `/admin/packages/${packageId}/departures/${depId}`
      );
      syncDrafts(res.data.data.package.departures || []);
    } catch (err) {
      setDepError(extractApiError(err, 'Unable to delete departure'));
    } finally {
      setDepBusy(false);
    }
  }

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-5">
      <div>
        <h3 className="text-lg font-extrabold text-slate-900 font-display">
          Departure Schedule Management
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Add future departure batches, adjust capacity (never below booked seats), or remove unbooked dates.
        </p>
      </div>

      <ErrorBanner error={depError} />

      <form
        onSubmit={handleAddDeparture}
        className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80"
      >
        <div className="sm:col-span-5">
          <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
            New Future Date
          </label>
          <input
            type="date"
            required
            value={newDep.date}
            onChange={(e) => setNewDep((p) => ({ ...p, date: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
            Capacity
          </label>
          <input
            type="number"
            required
            min={1}
            max={60}
            value={newDep.capacity}
            onChange={(e) => setNewDep((p) => ({ ...p, capacity: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={depBusy}
            className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            + Add Departure
          </button>
        </div>
      </form>

      {departures.length === 0 ? (
        <p className="text-sm text-slate-500">No departures configured yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/80 text-sm">
            <thead className="bg-slate-50/90 text-left text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Booked Seats</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departures.map((dep) => (
                <tr key={dep._id} className="hover:bg-teal-50/35">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatDateOnly(dep.date)}
                    <span className="ml-2 text-xs font-mono text-slate-400">({dep.date})</span>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-700 tabular-nums">{dep.bookedSeats}</td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={dep.bookedSeats || 1}
                      max={60}
                      value={capacityDrafts[dep._id] ?? dep.capacity}
                      onChange={(e) =>
                        setCapacityDrafts((prev) => ({
                          ...prev,
                          [dep._id]: e.target.value,
                        }))
                      }
                      className="w-24 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={depBusy}
                      onClick={() => handleUpdateCapacity(dep._id)}
                      className="rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors cursor-pointer"
                    >
                      Update Cap
                    </button>
                    <button
                      type="button"
                      disabled={depBusy}
                      onClick={() => handleDeleteDeparture(dep._id)}
                      className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
