import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Circle, Package, Search, Truck, User } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import api, { getErrorMessage } from '../services/api';
import GoogleMap from '../components/GoogleMap';
import { io } from 'socket.io-client';

export default function TrackPickupPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookingCode, setBookingCode] = useState(searchParams.get('code') || '');
  const [booking, setBooking] = useState(null);
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!booking?.id) return;
    const socketUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/api\/?$/, '');
    const socket = io(socketUrl || undefined, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      socket.emit('join_tracking', {
        booking_id: booking.id,
        token: localStorage.getItem('ewaste_token'),
      });
    });
    socket.on('agent_location', (location) => {
      if (location.booking_id === booking.id) {
        setBooking((prev) => ({ ...prev, live_location: location }));
      }
    });
    return () => socket.disconnect();
  }, [booking?.id]);

  const fetchTracking = async (codeToLookup) => {
    const clean = (codeToLookup || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/bookings/track/${encodeURIComponent(clean)}`);
      setBooking(data.booking);
    } catch (err) {
      setBooking(null);
      setError(getErrorMessage(err, `Booking '${clean}' not found.`));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialCode = searchParams.get('code');
    if (initialCode) {
      setBookingCode(initialCode);
      fetchTracking(initialCode);
    }
    if (user?.role === 'user') {
      api
        .get('/bookings')
        .then(({ data }) => {
          setMyBookings(data.bookings || []);
          if (!initialCode && data.bookings?.length) {
            setBookingCode(data.bookings[0].booking_code);
            fetchTracking(data.bookings[0].booking_code);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!bookingCode.trim()) return;
    setSearchParams({ code: bookingCode.trim().toUpperCase() });
    fetchTracking(bookingCode);
  };

  const content = (
    <div className={user ? 'space-y-6' : 'mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8'}>
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Track E-Waste Pickup</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your Booking ID (e.g., <span className="font-semibold text-emerald-700">EW-2026-1005</span>) to view real-time 7-stage progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={bookingCode}
            onChange={(e) => setBookingCode(e.target.value)}
            placeholder="Enter Booking ID (e.g. EW-2026-1005)"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm uppercase focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Track Booking
        </button>
      </form>

      {myBookings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Your Recent Bookings:</span>
          {myBookings.slice(0, 5).map((b) => (
            <button
              key={b.id}
              onClick={() => {
                setBookingCode(b.booking_code);
                setSearchParams({ code: b.booking_code });
                fetchTracking(b.booking_code);
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                booking?.booking_code === b.booking_code
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {b.booking_code}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Fetching live tracking status..." />
      ) : !booking ? (
        <EmptyState
          icon={Truck}
          title="Enter a Booking ID to Track"
          description="Follow every step from submission, confirmation, agent assignment, collection, and verified recycling."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {booking.live_location && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-12">
              <GoogleMap
                agentLocation={{ lat: Number(booking.live_location.latitude), lng: Number(booking.live_location.longitude) }}
                height="360px"
              />
              <p className="mt-2 px-2 text-xs text-slate-500">
                Last agent update: {new Date(booking.live_location.recorded_at).toLocaleString()}
                {booking.tracking_session?.is_active ? ' • Live tracking active' : ' • Tracking stopped'}
              </p>
            </div>
          )}
          {/* 7-Stage Status Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Booking ID</p>
                <h2 className="text-xl font-bold text-emerald-950">{booking.booking_code}</h2>
              </div>
              <StatusBadge status={booking.status} />
            </div>

            {booking.status === 'Rejected' || booking.status === 'Cancelled' ? (
              <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                This booking is currently marked as <strong>{booking.status}</strong>.
              </div>
            ) : null}

            <div className="mt-6 space-y-5">
              {(booking.timeline || []).map((item, idx) => (
                <div key={item.step} className="relative flex gap-4">
                  {idx < booking.timeline.length - 1 && (
                    <span
                      className={`absolute left-[13px] top-7 h-[calc(100%-8px)] w-0.5 ${
                        item.completed ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <div className="relative z-10 mt-0.5">
                    {item.completed ? (
                      <CheckCircle2 className="h-7 w-7 rounded-full bg-white text-emerald-600" />
                    ) : (
                      <Circle className="h-7 w-7 rounded-full bg-white text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1 pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={`text-sm font-bold ${item.completed ? 'text-slate-900' : 'text-slate-400'}`}>
                        {item.order}. {item.step}
                      </p>
                      {item.timestamp && (
                        <span className="text-xs text-slate-500">
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      )}
                    </div>
                    {item.remarks && (
                      <p className="mt-1 text-xs text-slate-600">{item.remarks}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pickup & Agent Summary */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                <Calendar className="h-4 w-4 text-emerald-600" />
                Pickup Details
              </h3>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Estimated Pickup Date</dt>
                  <dd className="font-semibold text-slate-900">{booking.estimated_pickup_date || booking.pickup_date}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Preferred Slot</dt>
                  <dd className="font-semibold text-slate-900">{booking.time_slot}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Estimated Weight</dt>
                  <dd className="font-semibold text-slate-900">{booking.estimated_total_weight_kg} kg</dd>
                </div>
                {booking.actual_collected_weight_kg != null && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Actual Collected Weight</dt>
                    <dd className="font-bold text-emerald-700">{booking.actual_collected_weight_kg} kg</dd>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-2.5">
                  <dt className="text-xs text-slate-500">Pickup Location</dt>
                  <dd className="mt-1 text-xs font-medium text-slate-800">{booking.pickup_address_snapshot}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                <User className="h-4 w-4 text-emerald-600" />
                Assigned Pickup Agent
              </h3>
              {booking.agent_name ? (
                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="font-bold text-slate-900">{booking.agent_name}</p>
                  {booking.partner_organization && (
                    <p className="text-xs text-emerald-700">{booking.partner_organization}</p>
                  )}
                  <p className="text-xs text-slate-600">Vehicle: {booking.vehicle_number || 'EV Collection Van'}</p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  An authorized pickup agent will be assigned once booking is confirmed.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                <Package className="h-4 w-4 text-emerald-600" />
                Items in This Pickup
              </h3>
              <ul className="mt-3 space-y-2">
                {(booking.items || []).map((item) => (
                  <li key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{item.product_name}</p>
                      <p className="text-slate-500">{item.category_name}</p>
                    </div>
                    <span className="font-semibold text-slate-700">
                      {item.quantity}x ({item.approx_weight_kg} kg)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="Track Pickup" subtitle="Follow your e-waste collection status in real time">
        {content}
      </DashboardLayout>
    );
  }
  return <PublicLayout>{content}</PublicLayout>;
}
