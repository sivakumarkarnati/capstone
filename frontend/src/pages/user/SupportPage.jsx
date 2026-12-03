import { useEffect, useState } from 'react';
import { HelpCircle, MessageSquarePlus } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

export default function SupportPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', category: 'Pickup Issue', booking_code: '', description: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/support/complaints');
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const { data } = await api.post('/support/complaints', form);
      setMessage(data.message);
      setForm({ subject: '', category: 'Pickup Issue', booking_code: '', description: '' });
      loadComplaints();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Help and Support" subtitle="Raise a support ticket or track resolution updates">
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MessageSquarePlus className="h-5 w-5 text-emerald-600" />
            <span>Submit Support Ticket</span>
          </h2>

          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">{error}</div>}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              placeholder="e.g., Reschedule pickup time slot"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Pickup Issue">Pickup Issue</option>
                <option value="Scheduling">Scheduling</option>
                <option value="Weight & Points">Weight & Points</option>
                <option value="Centre Inquiry">Centre Inquiry</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Booking ID (Optional)</label>
              <input
                type="text"
                value={form.booking_code}
                onChange={(e) => setForm((f) => ({ ...f, booking_code: e.target.value }))}
                placeholder="EW-2026-1005"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Description</label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe your issue or request..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            Submit Ticket
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <HelpCircle className="h-5 w-5 text-emerald-600" />
            <span>Your Support Tickets</span>
          </h2>
          {loading ? (
            <LoadingSpinner label="Loading tickets..." />
          ) : complaints.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">No support tickets raised yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {complaints.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{c.subject}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.category} {c.booking_code ? `• Booking ${c.booking_code}` : ''} • {new Date(c.created_at).toLocaleDateString()}
                  </p>
                  <p className="mt-2 text-xs text-slate-700">{c.description}</p>
                  {c.admin_response && (
                    <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                      <strong>Admin Response:</strong> {c.admin_response}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
