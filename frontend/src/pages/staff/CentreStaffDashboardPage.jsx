import { useEffect, useState } from 'react';
import { CheckCircle2, PackageCheck, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import api, { getErrorMessage } from '../../services/api';

export default function CentreStaffDashboardPage() {
  const [bookings, setBookings] = useState([]);
  const [code, setCode] = useState('');
  const [found, setFound] = useState(null);
  const [actualWeight, setActualWeight] = useState('');
  const [finalValue, setFinalValue] = useState('');
  const [accepted, setAccepted] = useState('');
  const [rejected, setRejected] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dropoff/staff/bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const search = async (e) => {
    e.preventDefault();
    setError('');
    setFound(null);
    try {
      const { data } = await api.get('/dropoff/staff/search', { params: { code } });
      setFound(data.booking);
      setActualWeight(data.booking.actual_collected_weight_kg || data.booking.estimated_total_weight_kg || '');
      setFinalValue(data.booking.estimated_minimum_value || '');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (!found) return;
    setError('');
    setMessage('');
    try {
      const { data } = await api.post(`/dropoff/staff/${found.id}/verify`, {
        actual_weight_kg: actualWeight,
        final_assessed_value: finalValue,
        accepted_items: accepted,
        rejected_items: rejected,
        adjustment_explanation: explanation,
      });
      setMessage(data.message);
      setFound(null);
      setCode('');
      setAccepted('');
      setRejected('');
      setExplanation('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Collection Centre Staff" subtitle="Verify QR-coded drop-offs and confirm received waste">
      {loading ? <LoadingSpinner label="Loading centre bookings..." /> : (
        <div className="space-y-5">
          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

          <form onSubmit={search} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter DO booking ID" className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm" />
            </div>
            <button className="rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white">Find Booking</button>
          </form>

          {found && (
            <form onSubmit={verify} className="rounded-2xl border border-emerald-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">Verify {found.booking_code}</h2>
              <p className="mt-1 text-xs text-slate-500">Estimated weight: {found.estimated_total_weight_kg} kg • Minimum estimate: ₹{found.estimated_minimum_value}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input required type="number" step="0.01" min="0.01" value={actualWeight} onChange={(e) => setActualWeight(e.target.value)} placeholder="Actual weight (kg)" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input required type="number" step="0.01" min="0" value={finalValue} onChange={(e) => setFinalValue(e.target.value)} placeholder="Final assessed value (₹)" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <textarea value={accepted} onChange={(e) => setAccepted(e.target.value)} placeholder="Accepted items" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <textarea value={rejected} onChange={(e) => setRejected(e.target.value)} placeholder="Rejected items" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Price adjustment explanation" className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </div>
              <button className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white">
                <CheckCircle2 className="h-4 w-4" />Confirm Waste Received
              </button>
            </form>
          )}

          {bookings.length === 0 ? (
            <EmptyState icon={PackageCheck} title="No expected drop-offs" description="Verified bookings assigned to this centre will appear here." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {bookings.map((booking) => (
                <button key={booking.id} onClick={() => { setCode(booking.booking_code); }} className="rounded-2xl border border-slate-200 bg-white p-4 text-left">
                  <div className="flex justify-between"><span className="font-mono font-bold text-emerald-900">{booking.booking_code}</span><span className="text-xs text-slate-500">{booking.status}</span></div>
                  <p className="mt-2 text-sm text-slate-700">{booking.customer_name}</p>
                  <p className="text-xs text-slate-500">{booking.pickup_date} • {booking.time_slot} • {booking.estimated_total_weight_kg} kg</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
