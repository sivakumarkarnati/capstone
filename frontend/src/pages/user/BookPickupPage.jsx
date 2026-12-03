import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, PackagePlus, Upload } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

const TIME_SLOTS = [
  '09:00 AM - 12:00 PM',
  '10:00 AM - 01:00 PM',
  '02:00 PM - 05:00 PM',
  '04:00 PM - 07:00 PM',
];

export default function BookPickupPage() {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [categories, setCategories] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [categoryId, setCategoryId] = useState(initialCategory);
  const [productType, setProductType] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [approxWeight, setApproxWeight] = useState('2.0');
  const [images, setImages] = useState([]);

  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/public/categories'), api.get('/user/addresses')])
      .then(([catRes, addrRes]) => {
        const cats = catRes.data.categories || [];
        setCategories(cats);
        if (!initialCategory && cats.length) {
          setCategoryId(String(cats[0].id));
        }
        const addrs = addrRes.data.addresses || [];
        setAddresses(addrs);
        const def = addrs.find((a) => a.is_default) || addrs[0];
        if (def) {
          setSelectedAddressId(String(def.id));
          setCity(def.city);
          setPinCode(def.pin_code);
          setPickupAddress(
            [def.address_line1, def.address_line2, def.city, def.state, def.pin_code].filter(Boolean).join(', ')
          );
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [initialCategory]);

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => String(c.id) === String(categoryId)),
    [categories, categoryId]
  );

  const productOptions = useMemo(() => {
    if (!selectedCategoryObj?.sample_products) return ['Electronic Device'];
    return selectedCategoryObj.sample_products.split(',').map((s) => s.trim()).filter(Boolean);
  }, [selectedCategoryObj]);

  useEffect(() => {
    if (productOptions.length && !productOptions.includes(productType)) {
      setProductType(productOptions[0]);
    }
  }, [productOptions]);

  const handleSelectSavedAddress = (addrId) => {
    setSelectedAddressId(addrId);
    const addr = addresses.find((a) => String(a.id) === addrId);
    if (addr) {
      setCity(addr.city);
      setPinCode(addr.pin_code);
      setPickupAddress(
        [addr.address_line1, addr.address_line2, addr.city, addr.state, addr.pin_code].filter(Boolean).join(', ')
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category_id', categoryId);
      formData.append('product_type', productType || 'Electronic Equipment');
      formData.append('product_name', productName);
      formData.append('quantity', String(quantity));
      formData.append('approx_weight_kg', String(approxWeight));
      if (selectedAddressId) formData.append('address_id', selectedAddressId);
      formData.append('pickup_address', pickupAddress);
      formData.append('city', city);
      formData.append('pin_code', pinCode);
      formData.append('pickup_date', pickupDate);
      formData.append('time_slot', timeSlot);
      formData.append('instructions', instructions);

      Array.from(images).forEach((file) => {
        formData.append('images', file);
      });

      const { data } = await api.post('/bookings', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCreatedBooking(data.booking);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <DashboardLayout title="Book E-Waste Pickup" subtitle="Schedule a doorstep collection with an authorized partner">
      {loading ? (
        <LoadingSpinner label="Preparing booking form..." />
      ) : createdBooking ? (
        <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Pickup Request Submitted!</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your unique Booking ID is{' '}
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-base font-bold text-emerald-800">
              {createdBooking.booking_code}
            </span>
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Scheduled for {createdBooking.pickup_date} ({createdBooking.time_slot}) at {createdBooking.city} - {createdBooking.pin_code}.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={`/track?code=${createdBooking.booking_code}`}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Track This Pickup
            </Link>
            <button
              onClick={() => {
                setCreatedBooking(null);
                setProductName('');
                setImages([]);
              }}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Book Another Pickup
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            {/* Item Details */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <PackagePlus className="h-5 w-5 text-emerald-600" />
                <span>Electronic Waste Item Details</span>
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    E-Waste Category
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} (+{cat.points_per_kg} pts/kg)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Electronic Product Type
                  </label>
                  <select
                    required
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    {productOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    <option value="Other Device">Other Device</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Product Name / Brand & Model
                  </label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. Dell Inspiron 15 Laptop / Samsung Galaxy S20"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Quantity (Units)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Approximate Total Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1000"
                    required
                    value={approxWeight}
                    onChange={(e) => setApproxWeight(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Upload Product Image(s) (Optional)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-600 hover:border-emerald-500">
                    <span className="flex items-center gap-2">
                      <Upload className="h-4 w-4 text-emerald-600" />
                      {images.length ? `${images.length} image(s) selected` : 'Choose PNG/JPG/WEBP files (max 5 MB)'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setImages(e.target.files || [])}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Address & Schedule */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPin className="h-5 w-5 text-emerald-600" />
                <span>Pickup Address & Schedule</span>
              </h2>

              {addresses.length > 0 && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Use Saved Address
                  </label>
                  <select
                    value={selectedAddressId}
                    onChange={(e) => handleSelectSavedAddress(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="">-- Enter custom address --</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}: {a.address_line1}, {a.city} ({a.pin_code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Full Pickup Address
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="House/Flat No., Street, Landmark"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">PIN Code</label>
                  <input
                    type="text"
                    required
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="560038"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    required
                    min={todayStr}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Preferred Time Slot
                  </label>
                  <select
                    required
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Additional Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g., Gate pass at security desk, heavy item on 2nd floor"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-base font-bold text-emerald-950">
                <Calendar className="h-5 w-5 text-emerald-600" />
                <span>Pickup Summary</span>
              </h3>

              <dl className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Category</dt>
                  <dd className="text-right font-semibold text-slate-900">{selectedCategoryObj?.name || '-'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Est. Weight</dt>
                  <dd className="font-semibold text-slate-900">{approxWeight || 0} kg</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Potential EcoPoints</dt>
                  <dd className="font-bold text-emerald-700">
                    ~{Math.round(Number(approxWeight || 0) * (selectedCategoryObj?.points_per_kg || 25))} pts
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5">
                  <dt className="text-slate-500">Minimum Est. Value</dt>
                  <dd className="font-bold text-emerald-700">
                    ₹{(Number(approxWeight || 0) * Number(selectedCategoryObj?.minimum_rate_per_kg || 0)).toFixed(2)}
                  </dd>
                </div>
              </dl>

              {selectedCategoryObj?.safe_disposal_guide && (
                <div className="rounded-xl bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900">
                  <p className="font-bold">Safe Preparation Tip:</p>
                  <p className="mt-1">{selectedCategoryObj.safe_disposal_guide}</p>
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                * EcoPoints are credited only after physical collection and verified recycling completion.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? 'Submitting Pickup...' : 'Submit Pickup Request'}
              </button>
            </div>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
