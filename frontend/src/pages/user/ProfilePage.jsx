import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2, User } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import api, { getErrorMessage } from '../../services/api';

export default function ProfilePage() {
  const { updateLocalUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ full_name: '', email: '', phone: '' });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pin_code: '',
    is_default: true,
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/user/profile');
      setProfile({
        full_name: data.user.full_name,
        email: data.user.email,
        phone: data.user.phone,
      });
      setAddresses(data.addresses || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const payload = {
        full_name: profile.full_name,
        phone: profile.phone,
        ...(passwords.new_password ? passwords : {}),
      };
      const { data } = await api.put('/user/profile', payload);
      updateLocalUser(data.user);
      setPasswords({ current_password: '', new_password: '' });
      setMessage(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const { data } = await api.post('/user/addresses', newAddr);
      setMessage(data.message);
      setNewAddr({
        label: 'Home',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        pin_code: '',
        is_default: false,
      });
      loadProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/user/addresses/${id}`);
      loadProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSetDefault = async (addr) => {
    try {
      await api.put(`/user/addresses/${addr.id}`, { is_default: true });
      loadProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your personal information and saved pickup addresses">
      {loading ? (
        <LoadingSpinner label="Loading profile..." />
      ) : (
        <div className="space-y-6">
          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Profile Details */}
            <form onSubmit={handleSaveProfile} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <User className="h-5 w-5 text-emerald-600" />
                <span>Account Information</span>
              </h2>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Full Name</label>
                <input
                  type="text"
                  required
                  value={profile.full_name}
                  onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Email</label>
                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Phone</label>
                <input
                  type="tel"
                  required
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-bold uppercase text-slate-600">Change Password (Optional)</p>
                <div className="mt-2 space-y-3">
                  <input
                    type="password"
                    value={passwords.current_password}
                    onChange={(e) => setPasswords((p) => ({ ...p, current_password: e.target.value }))}
                    placeholder="Current password"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                  <input
                    type="password"
                    value={passwords.new_password}
                    onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))}
                    placeholder="New password (min 6 chars)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Save Profile
              </button>
            </form>

            {/* Address Management */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  <span>Saved Pickup Addresses</span>
                </h2>
                <div className="mt-4 space-y-3">
                  {addresses.length === 0 ? (
                    <p className="text-xs text-slate-500">No saved addresses yet. Add one below for faster bookings.</p>
                  ) : (
                    addresses.map((addr) => (
                      <div key={addr.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{addr.label}</span>
                            {addr.is_default ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Default
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            {addr.address_line1}
                            {addr.address_line2 ? `, ${addr.address_line2}` : ''}, {addr.city}, {addr.state} - {addr.pin_code}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {!addr.is_default && (
                            <button
                              onClick={() => handleSetDefault(addr)}
                              className="text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              Set Default
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete address"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleAddAddress} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-800">
                  <Plus className="h-4 w-4 text-emerald-600" />
                  <span>Add New Address</span>
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={newAddr.label}
                    onChange={(e) => setNewAddr((a) => ({ ...a, label: e.target.value }))}
                    placeholder="Label (Home / Office)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newAddr.pin_code}
                    onChange={(e) => setNewAddr((a) => ({ ...a, pin_code: e.target.value }))}
                    placeholder="PIN Code"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newAddr.address_line1}
                    onChange={(e) => setNewAddr((a) => ({ ...a, address_line1: e.target.value }))}
                    placeholder="Street / House No."
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                  />
                  <input
                    type="text"
                    required
                    value={newAddr.city}
                    onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                    placeholder="City"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newAddr.state}
                    onChange={(e) => setNewAddr((a) => ({ ...a, state: e.target.value }))}
                    placeholder="State"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <label className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={newAddr.is_default}
                    onChange={(e) => setNewAddr((a) => ({ ...a, is_default: e.target.checked }))}
                  />
                  Set as default pickup address
                </label>
                <button type="submit" className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700">
                  Add Address
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
