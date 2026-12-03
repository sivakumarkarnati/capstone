import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Bell, CalendarPlus, CheckCheck, CheckCircle2, Clock, Package, Scale, Truck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import api, { getErrorMessage } from '../../services/api';

export default function UserDashboardPage() {
  const [data, setData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, notifRes] = await Promise.all([
        api.get('/user/dashboard'),
        api.get('/notifications'),
      ]);
      setData(dashRes.data);
      setNotifications(notifRes.data.notifications || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark notification as read.'));
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark notifications as read.'));
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <DashboardLayout title="User Dashboard" subtitle="Overview of your e-waste recycling impact and activity">
      {loading ? (
        <LoadingSpinner label="Loading your recycling dashboard..." />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard title="Total Pickups" value={data.stats.total_pickups} icon={Package} />
            <StatCard title="E-Waste Recycled" value={`${data.stats.total_ewaste_kg} kg`} icon={Scale} accent="forest" />
            <StatCard title="Pending Pickups" value={data.stats.pending_pickups} icon={Clock} accent="amber" />
            <StatCard title="Completed" value={data.stats.completed_pickups} icon={CheckCircle2} />
            <StatCard
              title="Reward Points"
              value={data.stats.reward_points}
              subtitle="Verified EcoPoints"
              icon={Award}
              accent="sky"
            />
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-950 p-6 text-white">
            <div>
              <h2 className="text-lg font-bold">Ready to recycle unused electronics?</h2>
              <p className="mt-1 text-xs text-emerald-200">
                Schedule a doorstep pickup or classify a device using our AI-ready identifier.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/book-pickup"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-400"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Book E-Waste Pickup</span>
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
              >
                <Truck className="h-4 w-4" />
                <span>Track Pickup</span>
              </Link>
              <Link
                to="/dropoff"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900"
              >
                <Package className="h-4 w-4" />
                <span>Self Drop-Off</span>
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recent Activity */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Recent Pickup Activity</h3>
                <Link to="/bookings" className="text-xs font-semibold text-emerald-700 hover:underline">
                  View All
                </Link>
              </div>
              {data.recent_bookings.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No pickups booked yet"
                    description="Book your first doorstep pickup to start tracking and earning EcoPoints."
                    action={
                      <Link to="/book-pickup" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
                        Book First Pickup
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {data.recent_bookings.map((b) => (
                    <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{b.booking_code}</p>
                        <p className="text-xs text-slate-500">
                          {b.pickup_date} • {b.time_slot} • {b.actual_collected_weight_kg || b.estimated_total_weight_kg} kg
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={b.status} />
                        <Link
                          to={`/track?code=${b.booking_code}`}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Track
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Bell className="h-4 w-4 text-emerald-600" />
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">No notifications yet.</p>
              ) : (
                <div className="mt-3 max-h-80 space-y-2.5 overflow-y-auto pr-1">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => !n.is_read && markRead(n.id)}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        n.is_read ? 'border-slate-100 bg-slate-50/70' : 'border-emerald-200 bg-emerald-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                      <p className="mt-1.5 text-[10px] text-slate-400">
                        {new Date(n.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
