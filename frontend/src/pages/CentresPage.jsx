import { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, Phone, Search, ShieldCheck } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import api, { getErrorMessage } from '../services/api';
import GoogleMap from '../components/GoogleMap';

export default function CentresPage() {
  const { user } = useAuth();
  const [centres, setCentres] = useState([]);
  const [selectedCentre, setSelectedCentre] = useState(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCentres = async (search = query, cat = categoryFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (cat.trim()) params.category = cat.trim();
      const { data } = await api.get('/centres', { params });
      setCentres(data.centres || []);
      if (data.centres?.length) {
        setSelectedCentre(data.centres[0]);
      } else {
        setSelectedCentre(null);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load verified recycling centres.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api
      .get('/public/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
    fetchCentres('', '');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchCentres(query, categoryFilter);
  };

  const content = (
    <div className={user ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8'}>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Verified Authorized Centres Only
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Authorized E-Waste Recycling Centres
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search verified collection & processing hubs by city, PIN code, or accepted waste category.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12"
      >
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by city (e.g. Bengaluru) or PIN code (e.g. 560038)"
            className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="">All E-Waste Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 md:col-span-3">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('');
              fetchCentres('', '');
            }}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading verified centres map..." />
      ) : centres.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No verified recycling centres matched your search"
          description="Try clearing your PIN code or category filter, or book a doorstep pickup instead."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Google Maps verified-centre locator */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
            <div className="h-[460px] w-full">
              <GoogleMap centres={centres} selectedCentre={selectedCentre} />
            </div>
          </div>

          {/* Centre List */}
          <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1 lg:col-span-5">
            {centres.map((centre) => {
              const isSelected = selectedCentre?.id === centre.id;
              return (
                <div
                  key={centre.id}
                  onClick={() => setSelectedCentre(centre)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{centre.name}</h3>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <ShieldCheck className="h-3 w-3" /> Verified
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{centre.address}, {centre.city}, {centre.state} - {centre.pin_code}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" /> {centre.contact_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" /> {centre.operating_hours}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(centre.accepted_categories || []).map((cat) => (
                      <span
                        key={cat}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 border-t border-slate-100 pt-2.5">
                    <a
                      href={centre.navigation_url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      <span>Navigate with Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  if (user) {
    return (
      <DashboardLayout title="Recycling Centres" subtitle="Authorized & CPCB-verified drop-off locations">
        {content}
      </DashboardLayout>
    );
  }
  return <PublicLayout>{content}</PublicLayout>;
}
