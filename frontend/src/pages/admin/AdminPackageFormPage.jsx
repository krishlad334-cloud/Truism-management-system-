import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorBanner, LoadingState } from '../../components/Feedback';
import {
  InitialDeparturesEditor,
  PackageDepartureManager,
} from '../../components/admin/PackageDepartureManager';
import { PackageItineraryEditor } from '../../components/admin/PackageItineraryEditor';
import { useAsyncData } from '../../hooks/useAsyncData';
import { apiClient, extractApiError } from '../../services/api';
import { paiseToRupeesInput, rupeesToPaise, toSlug } from '../../utils/format';

export function AdminPackageFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [formState, setFormState] = useState(null);
  const [departuresState, setDeparturesState] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const fetchEditorData = useCallback(async () => {
    const [destRes, vehRes] = await Promise.all([
      apiClient.get('/admin/destinations', { params: { limit: 50 } }),
      apiClient.get('/admin/vehicles', { params: { limit: 50 } }),
    ]);

    const allDestinations = destRes.data.data.items || [];
    const allVehicles = vehRes.data.data.items || [];
    const destinations = allDestinations.filter((d) => d.active);
    const vehicles = allVehicles.filter((v) => v.active);

    if (isEdit) {
      const pkgRes = await apiClient.get(`/admin/packages/${id}`);
      const pkg = pkgRes.data.data.package;

      if (pkg.destinationId && !destinations.some((d) => d._id === pkg.destinationId)) {
        const linked = allDestinations.find((d) => d._id === pkg.destinationId) || pkg.destination;
        if (linked) destinations.push(linked);
      }
      if (pkg.vehicleId && !vehicles.some((v) => v._id === pkg.vehicleId)) {
        const linked = allVehicles.find((v) => v._id === pkg.vehicleId) || pkg.vehicle;
        if (linked) vehicles.push(linked);
      }

      return {
        destinations,
        vehicles,
        initialForm: {
          title: pkg.title,
          slug: pkg.slug,
          destinationId: pkg.destinationId,
          vehicleId: pkg.vehicleId,
          description: pkg.description,
          imageUrl: pkg.imageUrl,
          days: pkg.days,
          nights: pkg.nights,
          priceInr: paiseToRupeesInput(pkg.pricePaise),
          pickupText: (pkg.pickupPoints || []).join(', '),
          facilitiesText: (pkg.facilities || []).join(', '),
          itinerary: (pkg.itinerary || []).map((item) => ({
            day: item.day,
            stopsText: (item.stops || []).join(', '),
            description: item.description,
          })),
          initialDepartures: [],
          active: Boolean(pkg.active),
        },
        initialDeparturesList: pkg.departures || [],
      };
    }

    return {
      destinations,
      vehicles,
      initialForm: {
        title: '',
        slug: '',
        destinationId: destinations[0]?._id || '',
        vehicleId: vehicles[0]?._id || '',
        description: '',
        imageUrl: '/images/dest-alpine-valley.jpg',
        days: 3,
        nights: 2,
        priceInr: '12999',
        pickupText: 'Central Railway Station',
        facilitiesText: 'AC Coach, Sightseeing',
        itinerary: [{ day: 1, stopsText: 'Main Square', description: 'Arrival and sightseeing' }],
        initialDepartures: [{ date: '', capacity: 12 }],
        active: true,
      },
      initialDeparturesList: [],
    };
  }, [id, isEdit]);

  const { data, loading, error: loadError, reload } = useAsyncData(
    fetchEditorData,
    'Unable to load package editor'
  );

  const form = formState || data?.initialForm;
  const departures = departuresState ?? data?.initialDeparturesList ?? [];

  function updateForm(updater) {
    setFormState((prev) => {
      const base = prev || data?.initialForm;
      return typeof updater === 'function' ? updater(base) : { ...base, ...updater };
    });
  }

  async function handleSubmitPackage(e) {
    e.preventDefault();
    if (!form) return;
    setSubmitError(null);
    setSaveMessage('');

    const pricePaise = rupeesToPaise(form.priceInr);
    if (!Number.isInteger(pricePaise) || pricePaise <= 0) {
      setSubmitError('Price in INR must be a positive amount.');
      return;
    }

    const basePayload = {
      title: form.title.trim(),
      slug: form.slug.trim().toLowerCase(),
      destinationId: form.destinationId,
      vehicleId: form.vehicleId,
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      days: Number(form.days),
      nights: Number(form.nights),
      pricePaise,
      pickupPoints: form.pickupText.split(',').map((s) => s.trim()).filter(Boolean),
      facilities: form.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
      itinerary: form.itinerary.map((row) => ({
        day: Number(row.day),
        stops: row.stopsText.split(',').map((s) => s.trim()).filter(Boolean),
        description: row.description.trim(),
      })),
      active: Boolean(form.active),
    };

    setSaving(true);
    try {
      if (isEdit) {
        const res = await apiClient.patch(`/admin/packages/${id}`, basePayload);
        setDeparturesState(res.data.data.package.departures || []);
        setSaveMessage('Package changes saved successfully.');
      } else {
        const departuresPayload = form.initialDepartures
          .filter((d) => d.date)
          .map((d) => ({ date: d.date, capacity: Number(d.capacity) }));
        const res = await apiClient.post('/admin/packages', {
          ...basePayload,
          departures: departuresPayload,
        });
        navigate(`/admin/packages/${res.data.data.package._id}/edit`, { replace: true });
      }
    } catch (err) {
      setSubmitError(extractApiError(err, 'Unable to save package'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading package builder..." />;
  if (loadError) return <ErrorBanner error={loadError} onRetry={reload} />;
  if (!form || !data) return null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-2">
        <Link
          to="/admin/packages"
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
        >
          ← Back to Packages
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
          {isEdit ? 'Edit Tour Package' : 'Create Tour Package'}
        </h2>
      </div>

      <ErrorBanner error={submitError} />
      {saveMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          {saveMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmitPackage}
        className="rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Package Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                updateForm((p) => ({
                  ...p,
                  title,
                  slug: isEdit ? p.slug : toSlug(title),
                }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Slug
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => updateForm((p) => ({ ...p, slug: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Destination
            </label>
            <select
              required
              value={form.destinationId}
              onChange={(e) => updateForm((p) => ({ ...p, destinationId: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {data.destinations.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.state}){!d.active ? ' [Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Assigned Vehicle
            </label>
            <select
              required
              value={form.vehicleId}
              onChange={(e) => updateForm((p) => ({ ...p, vehicleId: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            >
              {data.vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} ({v.type}, cap {v.capacity}){!v.active ? ' [Inactive]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Days
              </label>
              <input
                type="number"
                required
                min={1}
                max={30}
                value={form.days}
                onChange={(e) => updateForm((p) => ({ ...p, days: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Nights
              </label>
              <input
                type="number"
                required
                min={0}
                max={29}
                value={form.nights}
                onChange={(e) => updateForm((p) => ({ ...p, nights: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Price (INR)
              </label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={form.priceInr}
                onChange={(e) => updateForm((p) => ({ ...p, priceInr: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Hero Image URL
            </label>
            <input
              type="text"
              required
              value={form.imageUrl}
              onChange={(e) => updateForm((p) => ({ ...p, imageUrl: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
            Description
          </label>
          <textarea
            rows={3}
            required
            maxLength={3000}
            value={form.description}
            onChange={(e) => updateForm((p) => ({ ...p, description: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Pickup Points (comma separated)
            </label>
            <input
              type="text"
              required
              value={form.pickupText}
              onChange={(e) => updateForm((p) => ({ ...p, pickupText: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              Facilities (comma separated)
            </label>
            <input
              type="text"
              value={form.facilitiesText}
              onChange={(e) => updateForm((p) => ({ ...p, facilitiesText: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <PackageItineraryEditor
          itinerary={form.itinerary}
          onAdd={() =>
            updateForm((p) => ({
              ...p,
              itinerary: [
                ...p.itinerary,
                { day: p.itinerary.length + 1, stopsText: '', description: '' },
              ],
            }))
          }
          onRemove={(idx) =>
            updateForm((p) => ({
              ...p,
              itinerary: p.itinerary.filter((_, i) => i !== idx),
            }))
          }
          onChangeRow={(idx, field, val) =>
            updateForm((p) => ({
              ...p,
              itinerary: p.itinerary.map((it, i) => (i === idx ? { ...it, [field]: val } : it)),
            }))
          }
        />

        {!isEdit && (
          <InitialDeparturesEditor
            departures={form.initialDepartures}
            onAdd={() =>
              updateForm((p) => ({
                ...p,
                initialDepartures: [...p.initialDepartures, { date: '', capacity: 12 }],
              }))
            }
            onRemove={(idx) =>
              updateForm((p) => ({
                ...p,
                initialDepartures: p.initialDepartures.filter((_, i) => i !== idx),
              }))
            }
            onChangeRow={(idx, field, val) =>
              updateForm((p) => ({
                ...p,
                initialDepartures: p.initialDepartures.map((d, i) =>
                  i === idx ? { ...d, [field]: val } : d
                ),
              }))
            }
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => updateForm((p) => ({ ...p, active: e.target.checked }))}
              className="accent-teal-600"
            />
            Publish package (active)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Package Details' : 'Create Package'}
          </button>
        </div>
      </form>

      {isEdit && (
        <PackageDepartureManager
          packageId={id}
          departures={departures}
          onUpdated={setDeparturesState}
        />
      )}
    </div>
  );
}
