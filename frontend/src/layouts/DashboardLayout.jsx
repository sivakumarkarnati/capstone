import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarPlus,
  ClipboardList,
  Cpu,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Recycle,
  ShieldCheck,
  Truck,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function DashboardLayout({ children, title, subtitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const userLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/book-pickup', label: 'Book E-Waste Pickup', icon: CalendarPlus },
    { to: '/dropoff', label: 'Self Drop-Off', icon: MapPin },
    { to: '/bookings', label: 'My Bookings', icon: ClipboardList },
    { to: '/track', label: 'Track Pickup', icon: Truck },
    { to: '/centres', label: 'Recycling Centres', icon: MapPin },
    { to: '/rewards', label: 'Rewards', icon: Award },
    { to: '/ai-identifier', label: 'AI E-Waste Identifier', icon: Cpu },
    { to: '/profile', label: 'My Profile', icon: User },
    { to: '/support', label: 'Help and Support', icon: HelpCircle },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck },
    { to: '/centres', label: 'Public Centres Map', icon: MapPin },
    { to: '/track', label: 'Track Any Booking', icon: Truck },
    { to: '/profile', label: 'My Profile', icon: User },
  ];

  const partnerLinks = [
    { to: '/partner', label: 'Agent Operations', icon: PackageCheck },
    { to: '/track', label: 'Track Pickup', icon: Truck },
    { to: '/centres', label: 'Recycling Centres', icon: MapPin },
    { to: '/profile', label: 'My Profile', icon: User },
  ];

  const staffLinks = [
    { to: '/staff', label: 'Staff Dashboard', icon: PackageCheck },
    { to: '/profile', label: 'My Profile', icon: User },
  ];

  const navLinks =
    user?.role === 'admin'
      ? adminLinks
      : user?.role === 'partner'
        ? partnerLinks
        : user?.role === 'centre_staff'
          ? staffLinks
          : userLinks;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarBody = () => (
    <div className="flex h-full flex-col justify-between bg-emerald-950 text-emerald-100">
      <div>
        <div className="flex items-center justify-between border-b border-emerald-900 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Recycle className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold text-white">EcoCycle</span>
              <span className="block text-[11px] capitalize text-emerald-300">{user?.role} Portal</span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-900 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/dashboard' || item.to === '/admin' || item.to === '/partner' || item.to === '/staff'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-emerald-900 p-4">
        <div className="mb-3 rounded-xl bg-emerald-900/60 p-3">
          <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
          <p className="truncate text-xs text-emerald-300">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-800 bg-emerald-900/40 px-3 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-rose-600 hover:border-rose-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarBody />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <SidebarBody />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="Open Sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
                {subtitle && <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {user?.role === 'user' && (
                <Link
                  to="/dashboard"
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
                >
                  <Bell className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Alerts</span>
                </Link>
              )}
              <Link
                to="/"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Public Home
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
