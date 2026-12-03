import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Recycle } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const from = location.state?.from;
      if (from && from !== '/login') {
        navigate(from, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'partner') {
        navigate('/partner', { replace: true });
      } else if (user.role === 'centre_staff') {
        navigate('/staff', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-7 shadow-lg shadow-emerald-950/5 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <Recycle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Sign In to EcoCycle</h1>
            <p className="mt-1 text-sm text-slate-500">Access your Citizen, Partner, or Admin dashboard</p>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Email Address</label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-emerald-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Demo Quick-Fill Accounts</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => fillDemo('aarav@example.com', 'User@123')}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                User
              </button>
              <button
                type="button"
                onClick={() => fillDemo('partner@ecorecycle.in', 'Partner@123')}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                Partner
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@ecorecycle.in', 'Admin@123')}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo('staff@ecorecycle.in', 'Staff@123')}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                Staff
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to EcoCycle?{' '}
            <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
