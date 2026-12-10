import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Navigation, PackagePlus } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import DashboardLayout from '../../layouts/DashboardLayout';
import GoogleMap from '../../components/GoogleMap';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

const SLOTS = ['09:00 AM - 12:00 PM', '10:00 AM - 01:00 PM', '02:00 PM - 05:00 PM', '04:00 PM - 07:00 PM'];

export default function DropoffBookingPage() {
  const [categories, setCategories] = useState([]);
  const [centres, setCentres] = useState([]);
  const [selectedCentre, setSelectedCentre] = useState(null);
  const [customerLocation, setCustomerLocation] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [weight, setWeight] = useState('1');
  const [items, setItems] = useState([]);
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    Promise.all([api.get('/public/categories'), api.get('/centres')])
      .then(([catRes, centreRes]) => {
        setCategories(catRes.data.categories || []);
        setCentres(centreRes.data.centres || []);
        setSelectedCentre((centreRes.data.centres || [])[0] || null);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const estimate = useMemo(
    () => items.reduce((sum, item) => {
      const category = categories.find((c) => String(c.id) === String(item.category_id));
      return sum + Number(item.weight_kg || 0) * Number(category?.minimum_rate_per_kg || 0);
    }, 0),
    [items, categories],
  );

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError('Browser geolocation is not available.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setCustomerLocation({ lat: coords.latitude, lng: coords.longitude }),
      () => setError('Location permission was denied. Search for a centre manually.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const addItem = () => {
    if (!categoryId || !productName || Number(weight) <= 0) {
      setError('Choose a category, enter a product name, and add a positive weight.');
      return;
    }
    setError('');
    setItems((prev) => [...prev, {
      category_id: categoryId,
      product_name: productName,
      quantity: Number(quantity),
      weight_kg: Number(weight),
    }]);
    setProductName('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCentre || items.length === 0) {
      setError('Select a centre and add at least one e-waste item.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/dropoff/bookings', {
        centre_id: selectedCentre.id,
        pickup_date: date,
        time_slot: timeSlot,
        items,
        notes,
      });
      setBooking(data.booking);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <DashboardLayout title="Book Self Drop-Off" subtitle="Book a verified centre appointment and receive a QR verification code">
      {loading ? <LoadingSpinner label="Loading centres and prices..." /> : booking ? (
        <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Drop-Off Confirmed</h2>
          <p className="mt-2 font-mono text-lg font-bold text-emerald-800">{booking.booking_code}</p>
          <div className="mx-auto mt-5 w-fit rounded-2xl border border-slate-200 p-4">
            <QRCodeSVG value={booking.qr_token} size={180} />
          </div>
          <p className="mt-4 text-sm text-slate-600">
            Present this QR code at {booking.centre_name}, {booking.address}, {booking.city}.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${booking.latitude},${booking.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Google Maps Directions
            </a>
            <Link to="/dashboard" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
              Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold text-slate-900"><MapPin className="h-5 w-5 text-emerald-600" />Choose a verified centre</h2>
                <button type="button" onClick={detectLocation} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <Navigation className="h-3.5 w-3.5" />Use my location
                </button>
              </div>
              <div className="mt-4 h-72 overflow-hidden rounded-xl">
                <GoogleMap centres={centres} selectedCentre={selectedCentre} customerLocation={customerLocation} height="288px" />
              </div>
              <select
                value={selectedCentre?.id || ''}
                onChange={(e) => setSelectedCentre(centres.find((c) => String(c.id) === e.target.value))}
                className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {centres.map((centre) => <option key={centre.id} value={centre.id}>{centre.name} — {centre.city}</option>)}
              </select>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 font-bold text-slate-900"><PackagePlus className="h-5 w-5 text-emerald-600" />E-waste items</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                  <option value="">Select category</option>
                  {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
                <input value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Product name" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Quantity" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input type="number" min="0.1" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight (kg)" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <button type="button" onClick={addItem} className="mt-3 rounded-xl border border-emerald-600 px-4 py-2 text-xs font-semibold text-emerald-700">Add Item</button>
              {items.map((item, index) => (
                <div key={index} className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span>{item.product_name} — {item.quantity} unit(s) — {item.weight_kg} kg</span>
                  <button type="button" onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))} className="font-semibold text-rose-600">Remove</button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 font-bold text-slate-900"><Calendar className="h-5 w-5 text-emerald-600" />Appointment</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                  {SLOTS.map((slot) => <option key={slot}>{slot}</option>)}
                </select>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional instructions" className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-emerald-200 bg-white p-5">
              <h3 className="font-bold text-slate-900">Minimum Value Estimate</h3>
              <p className="mt-3 text-3xl font-bold text-emerald-700">₹{estimate.toFixed(2)}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                This is an estimate based on admin-configured minimum rates. Final value depends on inspection and material condition.
              </p>
              <button type="submit" disabled={submitting} className="mt-5 w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-60">
                {submitting ? 'Confirming...' : 'Confirm Self Drop-Off'}
              </button>
            </div>
          </aside>
        </form>
      )}
    </DashboardLayout>
  );
}
