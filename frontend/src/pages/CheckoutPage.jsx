import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ErrorBanner, LoadingState } from '../components/Feedback';
import { DemoPaymentSelector } from '../components/checkout/DemoPaymentSelector';
import { TravellerListSection } from '../components/checkout/TravellerListSection';
import { useAuth } from '../context/useAuth';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient, extractApiError } from '../services/api';
import { formatDateOnly, formatINR } from '../utils/format';

export function CheckoutPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const requestedDepId = searchParams.get('departureId') || '';

  const [selectedDepartureId, setSelectedDepartureId] = useState('');
  const [travellers, setTravellers] = useState(() => [
    { name: user?.name || '', age: 26 },
  ]);
  const [contactName, setContactName] = useState(() => user?.name || '');
  const [contactEmail, setContactEmail] = useState(() => user?.email || '');
  const [contactPhone, setContactPhone] = useState(() => user?.phone || '');
  const [selectedPickupPoint, setSelectedPickupPoint] = useState('');
  const [method, setMethod] = useState('upi');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const checkoutKeyRef = useRef(null);
  const lastPayloadHashRef = useRef('');

  const fetchPackage = useCallback(async () => {
    const res = await apiClient.get(`/packages/${id}`);
    return res.data.data.package;
  }, [id]);

  const { data: pkg, loading, error: loadError, reload } = useAsyncData(
    fetchPackage,
    'Unable to load checkout package'
  );

  const bookableDepartures = useMemo(
    () => (pkg?.departures || []).filter((d) => d.isBookable),
    [pkg]
  );

  const departureId = useMemo(() => {
    if (selectedDepartureId && bookableDepartures.some((d) => d._id === selectedDepartureId)) {
      return selectedDepartureId;
    }
    const matchingReq = bookableDepartures.find((d) => d._id === requestedDepId);
    return matchingReq?._id || bookableDepartures[0]?._id || '';
  }, [bookableDepartures, requestedDepId, selectedDepartureId]);

  const pickupPoint = useMemo(() => {
    const list = pkg?.pickupPoints || [];
    if (selectedPickupPoint && list.includes(selectedPickupPoint)) {
      return selectedPickupPoint;
    }
    return list[0] || '';
  }, [pkg, selectedPickupPoint]);

  const selectedDeparture = useMemo(
    () => (pkg?.departures || []).find((d) => d._id === departureId) || null,
    [pkg, departureId]
  );

  const totalPaise = (pkg?.pricePaise || 0) * travellers.length;

  function addTraveller() {
    if (travellers.length < 10) {
      setTravellers((prev) => [...prev, { name: '', age: 25 }]);
    }
  }

  function removeTraveller(index) {
    if (travellers.length > 1) {
      setTravellers((prev) => prev.filter((_, idx) => idx !== index));
    }
  }

  function updateTraveller(index, field, value) {
    setTravellers((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, [field]: field === 'age' ? Number(value) : value }
          : item
      )
    );
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!departureId) {
      setSubmitError('Please select a bookable departure date');
      return;
    }

    const corePayload = {
      packageId: pkg._id,
      departureId,
      travellers: travellers.map((t) => ({
        name: t.name.trim(),
        age: Number(t.age),
      })),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      pickupPoint,
      method,
    };

    const payloadSignature = JSON.stringify(corePayload);
    if (!checkoutKeyRef.current || lastPayloadHashRef.current !== payloadSignature) {
      checkoutKeyRef.current = crypto.randomUUID();
      lastPayloadHashRef.current = payloadSignature;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/bookings', {
        ...corePayload,
        checkoutKey: checkoutKeyRef.current,
      });
      navigate(`/booking-success/${res.data.data.booking._id}`, { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Checkout could not be completed');
      setSubmitError(parsed);
      if (parsed.status === 409) {
        reload();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Preparing secure demo checkout..." />;

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner error={loadError} onRetry={reload} />
        <Link to="/packages" className="inline-block text-sm font-bold text-teal-700 hover:underline">
          ← Back to Packages
        </Link>
      </div>
    );
  }

  if (!pkg) return null;

  return (
    <div className="bg-[#FAF9F6] min-h-[75vh]">
      {/* Dark Slate & Teal Header */}
      <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-9 border-b border-slate-800">
        <div className="tn-container space-y-3">
          <Link
            to={`/packages/${pkg._id}`}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-bold text-teal-200 hover:bg-white/20 transition-colors"
          >
            ← Back to Package Details
          </Link>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Tour Checkout</h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Simulated settlement flow — no real card or UPI credentials are stored or transmitted.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-teal-200">
                1. Departure
              </span>
              <span className="rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-teal-200">
                2. Travellers
              </span>
              <span className="rounded-full bg-teal-500/20 border border-teal-400/30 px-3 py-1 text-teal-200">
                3. Contact
              </span>
              <span className="rounded-full bg-orange-500/20 border border-orange-400/40 px-3 py-1 text-orange-200">
                4. Demo Pass
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="tn-container py-8 space-y-6">
        <ErrorBanner error={submitError} />

        <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Departure & Pickup */}
            <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-extrabold text-white">
                  1
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 font-display">
                  Departure Batch &amp; Boarding Point
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-dep" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Departure Date
                  </label>
                  <select
                    id="chk-dep"
                    required
                    value={departureId}
                    onChange={(e) => setSelectedDepartureId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  >
                    {bookableDepartures.length === 0 && (
                      <option value="">No bookable departures available</option>
                    )}
                    {bookableDepartures.map((dep) => (
                      <option key={dep._id} value={dep._id}>
                        {formatDateOnly(dep.date)} ({dep.remainingSeats} seats left)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="chk-pickup" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Pickup Hub
                  </label>
                  <select
                    id="chk-pickup"
                    required
                    value={pickupPoint}
                    onChange={(e) => setSelectedPickupPoint(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  >
                    {(pkg.pickupPoints || []).map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <TravellerListSection
              travellers={travellers}
              onAdd={addTraveller}
              onRemove={removeTraveller}
              onUpdate={updateTraveller}
            />

            {/* Step 3: Primary Contact */}
            <div className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-extrabold text-white">
                  3
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 font-display">
                  Primary Contact Details
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-cname" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Contact Name
                  </label>
                  <input
                    id="chk-cname"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-cemail" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Contact Email
                  </label>
                  <input
                    id="chk-cemail"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="chk-cphone" className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                    Phone (7–15 digits)
                  </label>
                  <input
                    id="chk-cphone"
                    type="tel"
                    required
                    pattern="\d{7,15}"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <DemoPaymentSelector method={method} onChange={setMethod} />
          </div>

          {/* Sticky Conversion Fare Summary */}
          <aside className="lg:col-span-4 rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xl shadow-slate-900/5 space-y-5 lg:sticky lg:top-24">
            <div className="pb-4 border-b border-slate-100">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                Reservation Summary
              </span>
              <h2 className="text-lg font-extrabold text-slate-900 font-display mt-0.5">
                {pkg.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {pkg.destination?.name} · {pkg.nights} Nights / {pkg.days} Days
              </p>
              {selectedDeparture && (
                <div className="mt-3 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-bold text-teal-800">
                  Batch: {formatDateOnly(selectedDeparture.date)} · {selectedDeparture.remainingSeats} seats remaining
                </div>
              )}
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Price per traveller</span>
                <span className="font-bold text-slate-900 tabular-nums">{formatINR(pkg.pricePaise)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Traveller count</span>
                <span className="font-bold text-slate-900 tabular-nums">× {travellers.length}</span>
              </div>
              <div className="flex justify-between pt-3.5 border-t border-slate-100 text-lg font-extrabold text-slate-900">
                <span>Total Demo Payable</span>
                <span className="text-teal-700 tabular-nums font-display">{formatINR(totalPaise)}</span>
              </div>
            </div>

            {selectedDeparture && travellers.length > selectedDeparture.remainingSeats && (
              <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl p-3">
                Traveller count ({travellers.length}) exceeds remaining batch seats ({selectedDeparture.remainingSeats}).
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || bookableDepartures.length === 0}
              className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
            >
              {submitting ? 'Reserving Seats...' : `Confirm Demo Booking (${formatINR(totalPaise)})`}
            </button>

            <p className="text-[11px] text-center text-slate-400">
              Protected by idempotent checkout locks and atomic capacity checks.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
