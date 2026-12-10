import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MapPin, PackageCheck, Phone, Scale, Truck, Upload } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import api, { getErrorMessage, resolveUploadUrl } from '../../services/api';

export default function PartnerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [activeModal, setActiveModal] = useState(null);
  const [nextStatus, setNextStatus] = useState('Waste Collected');
  const [actualWeight, setActualWeight] = useState('');
  const [remarks, setRemarks] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const gpsWatchRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, assignRes] = await Promise.all([
        api.get('/partner/dashboard'),
        api.get('/partner/assignments'),
      ]);
      setDashboard(dashRes.data);
      setAssignments(assignRes.data.assignments || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (gpsWatchRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
    };
  }, []);

  const handleAccept = async (bookingId) => {
    setError('');
    setMessage('');
    try {
      const { data } = await api.post(`/partner/assignments/${bookingId}/accept`);
      setMessage(data.message);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const startLiveTracking = async (bookingId) => {
    setError('');
    setMessage('');
    try {
      await api.post(`/partner/assignments/${bookingId}/tracking/start`);
      if (!navigator.geolocation) {
        setError('This browser does not support GPS tracking.');
        return;
      }
      if (gpsWatchRef.current != null) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
      }
      const watchId = navigator.geolocation.watchPosition(
        async ({ coords }) => {
          try {
            await api.post(`/partner/assignments/${bookingId}/location`, {
              latitude: coords.latitude,
              longitude: coords.longitude,
              accuracy_meters: coords.accuracy,
              heading: coords.heading,
              speed_kmh: coords.speed == null ? null : coords.speed * 3.6,
            });
          } catch (err) {
            setError(getErrorMessage(err));
          }
        },
        () => setError('GPS location is unavailable. Allow location permission and try again.'),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
      );
      gpsWatchRef.current = watchId;
      setMessage('Live GPS tracking started. Keep this page open.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const stopLiveTracking = async (bookingId) => {
    try {
      if (gpsWatchRef.current != null) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
      await api.post(`/partner/assignments/${bookingId}/tracking/stop`);
      setMessage('Live GPS tracking stopped.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openUpdateModal = (booking) => {
    setActiveModal(booking);
    const defaultNext =
      booking.status === 'Pickup Agent Assigned'
        ? 'Pickup in Progress'
        : booking.status === 'Waste Collected'
          ? 'Sent for Recycling'
          : 'Waste Collected';
    setNextStatus(defaultNext);
    setActualWeight(booking.actual_collected_weight_kg || booking.estimated_total_weight_kg || '');
    setRemarks('');
    setProofFile(null);
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!activeModal) return;
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      formData.append('remarks', remarks);
      if (actualWeight !== '') {
        formData.append('actual_collected_weight_kg', String(actualWeight));
      }
      if (proofFile) {
        formData.append('proof_image', proofFile);
      }

      const { data } = await api.post(`/partner/assignments/${activeModal.id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage(data.message);
      setActiveModal(null);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = assignments.filter((a) =>
    tab === 'active'
      ? ['Pickup Agent Assigned', 'Pickup in Progress', 'Waste Collected'].includes(a.status)
      : ['Sent for Recycling', 'Recycling Completed'].includes(a.status)
  );

  return (
    <DashboardLayout
      title="Recycling Partner & Agent Portal"
      subtitle="Manage assigned doorstep pickups, record collected weight, and upload proof"
    >
      {loading ? (
        <LoadingSpinner label="Loading assigned pickups..." />
      ) : (
        <div className="space-y-6">
          {dashboard?.agent && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Authorized Collection Partner
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {dashboard.agent.organization_name || 'Pickup Agent'}
                </h2>
                <p className="text-xs text-slate-500">
                  City: {dashboard.agent.service_city} • Vehicle: {dashboard.agent.vehicle_number || 'N/A'} • License:{' '}
                  {dashboard.agent.license_number || 'Pending'}
                </p>
              </div>
              <StatusBadge status={dashboard.agent.verification_status || 'pending'} />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Assigned" value={dashboard?.stats.total_assigned || 0} icon={Truck} />
            <StatCard title="Active Pickups" value={dashboard?.stats.active_pickups || 0} icon={PackageCheck} accent="amber" />
            <StatCard title="Completed" value={dashboard?.stats.completed_collections || 0} icon={CheckCircle2} />
            <StatCard
              title="Total Collected"
              value={`${dashboard?.stats.total_collected_kg || 0} kg`}
              icon={Scale}
              accent="forest"
            />
          </div>

          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <div className="flex gap-2 border-b border-slate-200">
            <button
              onClick={() => setTab('active')}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                tab === 'active' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'
              }`}
            >
              Active Assignments
            </button>
            <button
              onClick={() => setTab('history')}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                tab === 'history' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500'
              }`}
            >
              Pickup History
            </button>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Truck}
              title={tab === 'active' ? 'No active pickups assigned' : 'No completed pickup history yet'}
              description="Assigned pickups from the administrator will appear here."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-emerald-950">{item.booking_code}</span>
                        <StatusBadge status={item.status} />
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          Assignment: {item.assignment_status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.pickup_date} ({item.time_slot}) • Customer: <strong>{item.customer_name}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {item.assignment_status === 'assigned' && (
                        <button
                          onClick={() => handleAccept(item.id)}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Accept Assignment
                        </button>
                      )}
                      {['Pickup Agent Assigned', 'Pickup in Progress'].includes(item.status) && (
                        <>
                          <button
                            onClick={() => startLiveTracking(item.id)}
                            className="rounded-xl border border-emerald-600 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Start Live GPS
                          </button>
                          <button
                            onClick={() => stopLiveTracking(item.id)}
                            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Stop GPS
                          </button>
                        </>
                      )}
                      {tab === 'active' && (
                        <button
                          onClick={() => openUpdateModal(item)}
                          className="rounded-xl border border-emerald-600 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                        >
                          Update Status & Weight
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <div className="space-y-1.5 text-xs text-slate-600 md:col-span-2">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item.pickup_address_snapshot}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{item.customer_phone}</span>
                      </p>
                      {item.instructions && (
                        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900">
                          <strong>Note:</strong> {item.instructions}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 pt-2">
                        {(item.items || []).map((prod) => (
                          <span key={prod.id} className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                            {prod.product_name} ({prod.quantity}x • {prod.approx_weight_kg} kg)
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 text-xs">
                      <p>Est. Weight: <strong>{item.estimated_total_weight_kg} kg</strong></p>
                      <p className="mt-1">
                        Actual Collected:{' '}
                        <strong className="text-emerald-700">
                          {item.actual_collected_weight_kg ? `${item.actual_collected_weight_kg} kg` : 'Pending'}
                        </strong>
                      </p>
                      {item.collection_proof_url && (
                        <a
                          href={resolveUploadUrl(item.collection_proof_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block font-semibold text-emerald-700 underline"
                        >
                          View Collection Proof
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleStatusUpdate} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Update Pickup {activeModal.booking_code}</h3>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">New Status</label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Pickup in Progress">Pickup in Progress</option>
                <option value="Waste Collected">Waste Collected</option>
                <option value="Sent for Recycling">Sent for Recycling</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Actual Collected Weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required={nextStatus === 'Waste Collected'}
                value={actualWeight}
                onChange={(e) => setActualWeight(e.target.value)}
                placeholder="e.g. 7.2"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Upload Collection Proof (Optional Image)
              </label>
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2.5 text-xs text-slate-600">
                <Upload className="h-4 w-4 text-emerald-600" />
                <span>{proofFile ? proofFile.name : 'Choose proof photo (PNG/JPG)'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Remarks</label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Collection scale reading or dispatch notes"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
