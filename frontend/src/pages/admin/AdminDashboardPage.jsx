import { useEffect, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageSquareWarning,
  Package,
  Plus,
  Scale,
  Trash2,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const TABS = [
  { id: 'overview', label: 'Overview & Analytics' },
  { id: 'bookings', label: 'Bookings & Dispatch' },
  { id: 'centres', label: 'Recycling Centres' },
  { id: 'partners', label: 'Verify Partners' },
  { id: 'users', label: 'Users' },
  { id: 'prices', label: 'E-Waste Price Management' },
  { id: 'complaints', label: 'Complaints' },
];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [agents, setAgents] = useState([]);
  const [users, setUsers] = useState([]);
  const [centres, setCentres] = useState([]);
  const [partners, setPartners] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [prices, setPrices] = useState([]);
  const [priceEdits, setPriceEdits] = useState({});

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [newCentre, setNewCentre] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    pin_code: '',
    latitude: '12.9716',
    longitude: '77.5946',
    contact_number: '',
    operating_hours: 'Mon-Sat: 9:00 AM - 6:00 PM',
    is_verified: true,
  });

  const [complaintEdits, setComplaintEdits] = useState({});

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, bk, ag, us, ct, pt, pr, cp] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/bookings'),
        api.get('/admin/agents'),
        api.get('/admin/users'),
        api.get('/admin/centres'),
        api.get('/admin/partners'),
        api.get('/admin/prices'),
        api.get('/admin/complaints'),
      ]);
      setOverview(ov.data);
      setBookings(bk.data.bookings || []);
      setAgents(ag.data.agents || []);
      setUsers(us.data.users || []);
      setCentres(ct.data.centres || []);
      setPartners(pt.data.partners || []);
      setPrices(pr.data.prices || []);
      setComplaints(cp.data.complaints || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const updatePrice = async (categoryId, minimum, maximum) => {
    setError('');
    setMessage('');
    try {
      const { data } = await api.put(`/admin/prices/${categoryId}`, {
        minimum_rate_per_kg: Number(minimum),
        maximum_indicative_rate_per_kg: Number(maximum),
      });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDecision = async (bookingId, decision) => {
    setError('');
    setMessage('');
    try {
      const { data } = await api.post(`/admin/bookings/${bookingId}/decision`, { decision });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAssignAgent = async (bookingId, agentId) => {
    if (!agentId) return;
    try {
      const { data } = await api.post(`/admin/bookings/${bookingId}/assign-agent`, { agent_id: Number(agentId) });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleStatusChange = async (bookingId, status) => {
    try {
      const { data } = await api.patch(`/admin/bookings/${bookingId}/status`, { status });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleUser = async (userRow) => {
    try {
      const { data } = await api.patch(`/admin/users/${userRow.id}`, { is_active: !userRow.is_active });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handlePartnerVerify = async (partnerId, verification_status) => {
    try {
      const { data } = await api.patch(`/admin/partners/${partnerId}/verify`, { verification_status });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCreateCentre = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/centres', newCentre);
      setMessage(data.message);
      setNewCentre({
        name: '',
        address: '',
        city: '',
        state: '',
        pin_code: '',
        latitude: '12.9716',
        longitude: '77.5946',
        contact_number: '',
        operating_hours: 'Mon-Sat: 9:00 AM - 6:00 PM',
        is_verified: true,
      });
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleCentreVerify = async (centre) => {
    try {
      const { data } = await api.patch(`/admin/centres/${centre.id}`, { is_verified: !centre.is_verified });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteCentre = async (centreId) => {
    if (!window.confirm('Are you sure you want to delete this recycling centre?')) return;
    try {
      const { data } = await api.delete(`/admin/centres/${centreId}`);
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleComplaintSave = async (complaint) => {
    const edit = complaintEdits[complaint.id] || {};
    try {
      const { data } = await api.patch(`/admin/complaints/${complaint.id}`, {
        status: edit.status || complaint.status,
        admin_response: edit.admin_response ?? complaint.admin_response ?? '',
      });
      setMessage(data.message);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const res = await api.get('/admin/reports/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'ewaste_collection_report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const monthlyChartData = overview
    ? {
        labels: overview.monthly_series.map((m) => m.month),
        datasets: [
          {
            label: 'Collected E-Waste (kg)',
            data: overview.monthly_series.map((m) => m.collected_kg),
            backgroundColor: '#16a34a',
            borderRadius: 8,
          },
        ],
      }
    : null;

  const categoryChartData = overview
    ? {
        labels: overview.category_series.map((c) => c.category),
        datasets: [
          {
            data: overview.category_series.map((c) => c.total_kg),
            backgroundColor: [
              '#16a34a',
              '#064e3b',
              '#4ade80',
              '#0d9488',
              '#84cc16',
              '#0284c7',
              '#f59e0b',
              '#64748b',
            ],
            borderWidth: 2,
            borderColor: '#ffffff',
          },
        ],
      }
    : null;

  return (
    <DashboardLayout
      title="Administrator Control Panel"
      subtitle="Manage pickups, verify centres & partners, monitor analytics, and resolve tickets"
    >
      {loading ? (
        <LoadingSpinner label="Loading admin operations console..." />
      ) : (
        <div className="space-y-6">
          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  tab === t.id ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  <Download className="h-4 w-4" />
                  <span>Export CSV Report</span>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <StatCard title="Registered Users" value={overview.stats.total_users} icon={Users} />
                <StatCard title="Total Bookings" value={overview.stats.total_bookings} icon={Package} />
                <StatCard title="Pending Bookings" value={overview.stats.pending_bookings} icon={Clock} accent="amber" />
                <StatCard title="Completed Pickups" value={overview.stats.completed_pickups} icon={CheckCircle2} />
                <StatCard
                  title="Collected E-Waste"
                  value={`${overview.stats.total_ewaste_kg} kg`}
                  subtitle={`${overview.stats.co2_saved_kg} kg CO₂ saved`}
                  icon={Scale}
                  accent="forest"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
                  <h3 className="text-base font-bold text-slate-900">Monthly Collection Volume (kg)</h3>
                  <div className="mt-4 h-72">
                    {monthlyChartData && (
                      <Bar
                        data={monthlyChartData}
                        options={{ responsive: true, maintainAspectRatio: false }}
                      />
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
                  <h3 className="text-base font-bold text-slate-900">Category-Wise Waste Distribution (kg)</h3>
                  <div className="mt-4 flex h-72 items-center justify-center">
                    {categoryChartData && (
                      <Doughnut
                        data={categoryChartData}
                        options={{ responsive: true, maintainAspectRatio: false }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              {bookings.map((b) => (
                <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-emerald-950">{b.booking_code}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Customer: <strong>{b.customer_name}</strong> ({b.customer_phone}) • {b.city} - {b.pin_code} •{' '}
                        {b.pickup_date} ({b.time_slot})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === 'Booking Submitted' && (
                        <>
                          <button
                            onClick={() => handleDecision(b.id, 'approve')}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleDecision(b.id, 'reject')}
                            className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      <select
                        value={b.agent_id || ''}
                        onChange={(e) => handleAssignAgent(b.id, e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Assign Pickup Agent...</option>
                        {agents.map((ag) => (
                          <option key={ag.id} value={ag.id}>
                            {ag.full_name} ({ag.service_city})
                          </option>
                        ))}
                      </select>

                      <select
                        value={b.status}
                        onChange={(e) => handleStatusChange(b.id, e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        {[
                          'Booking Submitted',
                          'Booking Confirmed',
                          'Pickup Agent Assigned',
                          'Pickup in Progress',
                          'Waste Collected',
                          'Sent for Recycling',
                          'Recycling Completed',
                          'Rejected',
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Weight: Est. {b.estimated_total_weight_kg} kg
                      {b.actual_collected_weight_kg ? ` / Actual ${b.actual_collected_weight_kg} kg` : ''}
                    </span>
                    <span>
                      Assigned Agent: <strong>{b.agent_name || 'Unassigned'}</strong> • Points Credited:{' '}
                      <strong>{b.points_credited ? `${b.points_awarded} pts` : 'Pending Verification'}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CENTRES */}
          {tab === 'centres' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleCreateCentre} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Plus className="h-4 w-4 text-emerald-600" />
                  <span>Add Recycling Centre</span>
                </h3>
                <input
                  type="text"
                  required
                  value={newCentre.name}
                  onChange={(e) => setNewCentre((c) => ({ ...c, name: e.target.value }))}
                  placeholder="Centre Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newCentre.address}
                  onChange={(e) => setNewCentre((c) => ({ ...c, address: e.target.value }))}
                  placeholder="Full Street Address"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newCentre.city}
                    onChange={(e) => setNewCentre((c) => ({ ...c, city: e.target.value }))}
                    placeholder="City"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newCentre.state}
                    onChange={(e) => setNewCentre((c) => ({ ...c, state: e.target.value }))}
                    placeholder="State"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newCentre.pin_code}
                    onChange={(e) => setNewCentre((c) => ({ ...c, pin_code: e.target.value }))}
                    placeholder="PIN Code"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newCentre.contact_number}
                    onChange={(e) => setNewCentre((c) => ({ ...c, contact_number: e.target.value }))}
                    placeholder="Contact Phone"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newCentre.latitude}
                    onChange={(e) => setNewCentre((c) => ({ ...c, latitude: e.target.value }))}
                    placeholder="Latitude"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newCentre.longitude}
                    onChange={(e) => setNewCentre((c) => ({ ...c, longitude: e.target.value }))}
                    placeholder="Longitude"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={newCentre.is_verified}
                    onChange={(e) => setNewCentre((c) => ({ ...c, is_verified: e.target.checked }))}
                  />
                  Mark as Verified Authorized Centre (visible on public map)
                </label>
                <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white">
                  Add Centre
                </button>
              </form>

              <div className="space-y-3 lg:col-span-7">
                {centres.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-emerald-600" />
                        <p className="text-sm font-bold text-slate-900">{c.name}</p>
                        <StatusBadge status={c.is_verified ? 'verified' : 'pending'} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {c.address}, {c.city} - {c.pin_code} • {c.contact_number}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleCentreVerify(c)}
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                      >
                        {c.is_verified ? 'Unverify' : 'Verify Centre'}
                      </button>
                      <button
                        onClick={() => handleDeleteCentre(c.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PARTNERS */}
          {tab === 'partners' && (
            <div className="space-y-3">
              {partners.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-emerald-600" />
                      <h3 className="text-sm font-bold text-slate-900">{p.organization_name}</h3>
                      <StatusBadge status={p.verification_status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Contact: {p.full_name} ({p.email}) • License: <strong>{p.license_number}</strong> • {p.city} - {p.pin_code}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePartnerVerify(p.id, 'verified')}
                      className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Verify Partner
                    </button>
                    <button
                      onClick={() => handlePartnerVerify(p.id, 'rejected')}
                      className="rounded-xl border border-rose-200 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email & Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{u.full_name}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{u.email}</div>
                        <div>{u.phone}</div>
                      </td>
                      <td className="px-4 py-3 capitalize">{u.role}</td>
                      <td className="px-4 py-3">{u.total_bookings}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.is_active ? 'verified' : 'rejected'} />
                      </td>
                      <td className="px-4 py-3">
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUser(u)}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* E-WASTE PRICES */}
          {tab === 'prices' && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Minimum ₹/kg</th>
                    <th className="px-4 py-3">Maximum ₹/kg</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {prices.map((price) => {
                    const edit = priceEdits[price.category_id] || {};
                    return (
                      <tr key={price.category_id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{price.category_name}</td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={edit.minimum ?? price.minimum_rate_per_kg ?? ''}
                            onChange={(e) => setPriceEdits((prev) => ({
                              ...prev,
                              [price.category_id]: { ...prev[price.category_id], minimum: e.target.value },
                            }))}
                            className="w-28 rounded-lg border border-slate-300 px-2 py-1.5"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={edit.maximum ?? price.maximum_indicative_rate_per_kg ?? ''}
                            onChange={(e) => setPriceEdits((prev) => ({
                              ...prev,
                              [price.category_id]: { ...prev[price.category_id], maximum: e.target.value },
                            }))}
                            className="w-28 rounded-lg border border-slate-300 px-2 py-1.5"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => updatePrice(
                              price.category_id,
                              edit.minimum ?? price.minimum_rate_per_kg,
                              edit.maximum ?? price.maximum_indicative_rate_per_kg,
                            )}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Save
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* COMPLAINTS */}
          {tab === 'complaints' && (
            <div className="space-y-4">
              {complaints.map((c) => {
                const edit = complaintEdits[c.id] || {};
                return (
                  <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                          <MessageSquareWarning className="h-4 w-4 text-amber-600" />
                          <span>{c.subject}</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          By {c.customer_name} ({c.customer_email}) {c.booking_code ? `• ${c.booking_code}` : ''}
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-2 text-xs text-slate-700">{c.description}</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-12">
                      <select
                        value={edit.status ?? c.status}
                        onChange={(e) =>
                          setComplaintEdits((prev) => ({ ...prev, [c.id]: { ...prev[c.id], status: e.target.value } }))
                        }
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-3"
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                      <input
                        type="text"
                        value={edit.admin_response ?? c.admin_response ?? ''}
                        onChange={(e) =>
                          setComplaintEdits((prev) => ({
                            ...prev,
                            [c.id]: { ...prev[c.id], admin_response: e.target.value },
                          }))
                        }
                        placeholder="Write official resolution response..."
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-7"
                      />
                      <button
                        onClick={() => handleComplaintSave(c)}
                        className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white sm:col-span-2"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
