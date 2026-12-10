import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Recycle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="border-t border-emerald-900 bg-emerald-950 text-emerald-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Recycle className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold text-white">EcoCycle</span>
              <span className="block text-xs text-emerald-300">Smart E-Waste Management</span>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-emerald-200/80">
            Connecting households, institutions, and CPCB-authorized recyclers for safe, transparent, and rewarding electronic waste disposal.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-emerald-200/80">
            {user ? (
              <>
                <li><Link to="/book-pickup" className="hover:text-white">Book a Pickup</Link></li>
                <li><Link to="/centres" className="hover:text-white">Authorized Centres</Link></li>
                <li><Link to="/track" className="hover:text-white">Track Pickup</Link></li>
                <li><Link to="/ai-identifier" className="hover:text-white">AI E-Waste Identifier</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/" className="hover:text-white">Home</Link></li>
                <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              </>
            )}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Portals</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-emerald-200/80">
            <li><Link to="/login" className="hover:text-white">Citizen Login</Link></li>
            <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
            <li><Link to="/rewards" className="hover:text-white">EcoPoints Rewards</Link></li>
            <li><Link to="/support" className="hover:text-white">Help & Support</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact Us</h4>
          <ul className="mt-4 space-y-3 text-sm text-emerald-200/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>128 GreenTech Avenue, Indiranagar, Bengaluru 560038</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>+91 80 4123 4567</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>support@ecocycle-ewaste.in</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-emerald-900/80 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-emerald-300/80 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} EcoCycle Smart E-Waste Recycling & Management System.</p>
          <p>Built for responsible circular electronics recovery.</p>
        </div>
      </div>
    </footer>
  );
}
