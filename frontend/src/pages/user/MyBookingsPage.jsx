import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, ClipboardList, Star, Truck, XCircle } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import api, { getErrorMessage, resolveUploadUrl } from '../../services/api';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const { data } = await api.get('/bookings', { params });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleCancel = async (bookingId) => {
    try {
      const { data } = await api.post(`/bookings/${bookingId}/cancel`);
      setSuccessMsg(data.message);
      loadBookings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/support/feedback', {
        booking_id: feedbackModal.id,
        rating,
        comment,
      });
      setSuccessMsg(data.message);
      setFeedbackModal(null);
      setComment('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="My Bookings" subtitle="Manage and track all your e-waste pickup requests">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="Booking Submitted">Booking Submitted</option>
            <option value="Booking Confirmed">Booking Confirmed</option>
            <option value="Pickup Agent Assigned">Pickup Agent Assigned</option>
            <option value="Pickup in Progress">Pickup in Progress</option>
            <option value="Waste Collected">Waste Collected</option>
            <option value="Sent for Recycling">Sent for Recycling</option>
            <option value="Recycling Completed">Recycling Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <Link
            to="/book-pickup"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>New Pickup</span>
          </Link>
        </div>

        {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {successMsg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{successMsg}</div>}

        {loading ? (
          <LoadingSpinner label="Loading your bookings..." />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No pickup bookings found"
            description="Schedule a doorstep pickup for your unused electronics and track it here."
            action={
              <Link to="/book-pickup" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
                Book a Pickup
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-emerald-950">{b.booking_code}</span>
                      <StatusBadge status={b.status} />
                      {b.points_credited ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          +{b.points_awarded} EcoPoints
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Scheduled: <strong>{b.pickup_date}</strong> ({b.time_slot}) • {b.city} - {b.pin_code}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/track?code=${b.booking_code}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Track
                    </Link>
                    {(b.status === 'Booking Submitted' || b.status === 'Booking Confirmed') && (
                      <button
                        onClick={() => handleCancel(b.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                    {b.status === 'Recycling Completed' && (
                      <button
                        onClick={() => setFeedbackModal(b)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Rate Experience
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Items</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(b.items || []).map((item) => (
                        <div key={item.id} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                          {item.image_url && (
                            <img
                              src={resolveUploadUrl(item.image_url)}
                              alt={item.product_name}
                              className="h-9 w-9 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="font-semibold text-slate-900">{item.product_name}</p>
                            <p className="text-slate-500">
                              {item.category_name} • {item.quantity}x ({item.approx_weight_kg} kg)
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <p><strong>Address:</strong> {b.pickup_address_snapshot}</p>
                    <p className="mt-1">
                      <strong>Weight:</strong>{' '}
                      {b.actual_collected_weight_kg ? `${b.actual_collected_weight_kg} kg (verified)` : `${b.estimated_total_weight_kg} kg (est.)`}
                    </p>
                    {b.agent_name && <p className="mt-1"><strong>Agent:</strong> {b.agent_name}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {feedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleFeedbackSubmit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Rate Pickup {feedbackModal.booking_code}</h3>
            <div className="mt-4">
              <label className="block text-xs font-semibold uppercase text-slate-600">Rating (1-5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-4">
              <label className="block text-xs font-semibold uppercase text-slate-600">Comments</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how smooth the pickup and weighing process was..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
                Submit Feedback
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
