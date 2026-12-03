import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import HeroIllustration from '../assets/HeroIllustration';
import CategoryIcon from '../components/CategoryIcon';
import api from '../services/api';

const FALLBACK_CATEGORIES = [
  { id: 1, name: 'Computers and laptops', description: 'Desktops, laptops, servers, and storage drives.', points_per_kg: 40, icon_name: 'Laptop' },
  { id: 2, name: 'Mobile phones and tablets', description: 'Smartphones, tablets, and wearable electronics.', points_per_kg: 60, icon_name: 'Smartphone' },
  { id: 3, name: 'Batteries and chargers', description: 'Lithium-ion packs, UPS units, and power adapters.', points_per_kg: 35, icon_name: 'BatteryCharging' },
  { id: 4, name: 'TVs and monitors', description: 'LED/LCD televisions, monitors, and projectors.', points_per_kg: 30, icon_name: 'Monitor' },
  { id: 5, name: 'Printers and keyboards', description: 'Printers, scanners, keyboards, and Wi-Fi routers.', points_per_kg: 25, icon_name: 'Printer' },
  { id: 6, name: 'Refrigerators', description: 'Single/double-door fridges and deep freezers.', points_per_kg: 20, icon_name: 'Refrigerator' },
  { id: 7, name: 'Washing machines', description: 'Front-load, top-load washers, and dryers.', points_per_kg: 20, icon_name: 'WashingMachine' },
  { id: 8, name: 'Other electronic equipment', description: 'Microwaves, cameras, speakers, and consoles.', points_per_kg: 25, icon_name: 'Cpu' },
];

const FAQS = [
  {
    q: 'How do I book a doorstep e-waste pickup?',
    a: 'Create a free account, click "Book a Pickup", choose your e-waste category, product details, approximate weight, preferred date and time slot, and submit. You will receive a unique Booking ID immediately.',
  },
  {
    q: 'When are EcoPoints rewards credited to my account?',
    a: 'EcoPoints are only awarded after our authorized pickup agent collects your items and the recycling centre verifies completion ("Recycling Completed"). This prevents unverified claims and keeps rewards fair.',
  },
  {
    q: 'Are all listed recycling centres government-authorized?',
    a: 'Yes. Only centres that pass admin verification with valid CPCB/SPCB recycling licenses are visible on our public Recycling Centre Locator map.',
  },
  {
    q: 'What should I do with personal data on old laptops or phones?',
    a: 'Back up your files, sign out of cloud accounts, remove SIM/SD cards, and perform a factory reset or wipe storage before handing devices over.',
  },
  {
    q: 'Can I track my pickup in real time?',
    a: 'Yes! Use your unique Booking ID (e.g., EW-2026-1005) on the Track Pickup page to follow all 7 stages from submission through verified recycling completion.',
  },
];

export default function HomePage() {
  const [homeData, setHomeData] = useState({
    stats: {
      total_kg_recycled: 42.7,
      co2_prevented_kg: 61.5,
      completed_pickups: 4,
      verified_centres: 6,
      registered_users: 4,
    },
    categories: FALLBACK_CATEGORIES,
    testimonials: [],
  });
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/public/home-data')
      .then(({ data }) => {
        if (active) {
          setHomeData({
            stats: data.stats || homeData.stats,
            categories: data.categories?.length ? data.categories : FALLBACK_CATEGORIES,
            testimonials: data.testimonials || [],
          });
        }
      })
      .catch(() => {
        // Keep clean fallback categories if backend is offline during initial preview
      });
    return () => {
      active = false;
    };
  }, []);

  const statsCards = [
    { label: 'E-Waste Recycled', value: `${homeData.stats.total_kg_recycled} kg`, note: 'Verified collections' },
    { label: 'CO₂ Emissions Prevented', value: `${homeData.stats.co2_prevented_kg} kg`, note: 'Estimated lifecycle impact' },
    { label: 'Authorized Centres', value: `${homeData.stats.verified_centres}+`, note: 'Verified facilities only' },
    { label: 'Completed Pickups', value: `${homeData.stats.completed_pickups}+`, note: '100% tracked end-to-end' },
  ];

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50/70 via-white to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <Leaf className="h-3.5 w-3.5 text-emerald-600" />
              Responsible Electronic Waste Management
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl lg:leading-[1.12]">
              Give Your E-Waste a Second Life
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Dispose of old laptops, phones, batteries, and appliances responsibly. Schedule verified doorstep pickups, locate authorized recycling centres, track every collection stage, and earn EcoPoints.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/book-pickup"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <span>Book a Pickup</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/centres"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 py-3.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
              >
                <MapPin className="h-4 w-4 text-emerald-600" />
                <span>Explore Recycling Centres</span>
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Verified Recycling Partners
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> 7-Stage Pickup Tracking
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> AI-Ready Device Classifier
              </span>
            </div>
          </div>

          <HeroIllustration />
        </div>
      </section>

      {/* Environmental Impact Statistics */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statsCards.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">{stat.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-950">{stat.value}</p>
              <p className="mt-1 text-xs text-slate-500">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* E-Waste Categories */}
      <section className="bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Accepted Equipment</span>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">E-Waste Categories</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                From pocket smartphones to heavy household appliances, we route each category to specialized recovery lines.
              </p>
            </div>
            <Link
              to="/ai-identifier"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span>Unsure? Try AI Identifier</span>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {homeData.categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <CategoryIcon name={cat.icon_name} className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      +{cat.points_per_kg} pts/kg
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{cat.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{cat.description}</p>
                </div>
                <Link
                  to={`/book-pickup?category=${cat.id}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  <span>Schedule pickup</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Simple Workflow</span>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">How It Works</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Four transparent steps from scheduling your pickup to earning verified EcoPoints.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-4">
          {[
            { step: '01', title: 'Book or Scan', desc: 'Select your e-waste items, upload a photo, or use our AI-ready identifier to classify.', icon: Cpu },
            { step: '02', title: 'Agent Assigned', desc: 'An authorized recycling partner accepts your slot and arrives at your doorstep.', icon: Truck },
            { step: '03', title: 'Verified Weighing', desc: 'Waste is weighed on site, proof is uploaded, and items reach a verified facility.', icon: ShieldCheck },
            { step: '04', title: 'Earn EcoPoints', desc: 'Once recycling is verified complete, EcoPoints are credited to redeem rewards.', icon: Award },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold tracking-widest text-emerald-600">STEP {item.step}</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us & Recycling Awareness */}
      <section className="bg-emerald-950 py-16 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Why Choose EcoCycle</span>
            <h2 className="mt-2 text-3xl font-bold">Built for Trust, Traceability, and Real Environmental Impact</h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
              Informal scrap dismantling leaks lead, mercury, and cadmium into soil and groundwater. EcoCycle ensures every gram flows exclusively through verified recovery partners.
            </p>
            <div className="mt-7 space-y-4">
              {[
                { title: 'Only Verified Centres Displayed', desc: 'Every public drop-off centre passes administrative license verification before appearing on the map.' },
                { title: '7-Stage Chain of Custody', desc: 'Track your booking from submission, confirmation, agent dispatch, collection proof, to final recycling.' },
                { title: 'Anti-Fraud Verified Rewards', desc: 'Points are strictly unlocked only after recycling completion is verified, ensuring meaningful rewards.' },
              ].map((feat) => (
                <div key={feat.title} className="flex items-start gap-3 rounded-xl border border-emerald-800/80 bg-emerald-900/40 p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <h4 className="text-sm font-bold text-white">{feat.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/75">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-800 bg-emerald-900/50 p-7">
            <div className="flex items-center gap-2.5 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Recycling Awareness</span>
            </div>
            <h3 className="mt-3 text-2xl font-bold text-white">Why E-Waste Never Belongs in Household Bins</h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-emerald-950/70 p-4">
                <p className="text-2xl font-extrabold text-emerald-400">70%</p>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Of toxic heavy metals in landfills originate from improperly discarded electronics.
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-950/70 p-4">
                <p className="text-2xl font-extrabold text-emerald-400">95%</p>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Of materials inside computers and phones—copper, aluminum, gold, and plastics—are recoverable.
                </p>
              </div>
            </div>
            <ul className="mt-6 space-y-2.5 text-xs leading-relaxed text-emerald-100/85">
              <li>• Lithium-ion batteries crushed in garbage trucks cause severe landfill fires.</li>
              <li>• CRT/LCD panels contain lead and mercury that contaminate local water tables.</li>
              <li>• Certified recycling recovers rare-earth elements and lowers virgin mining energy by up to 80%.</li>
            </ul>
            <div className="mt-7">
              <Link
                to="/centres"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
              >
                <span>Find Nearest Authorized Centre</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Community Voices</span>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">Trusted by Responsible Recyclers</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(homeData.testimonials.length
            ? homeData.testimonials
            : [
                {
                  id: 1,
                  full_name: 'Aarav Menon',
                  rating: 5,
                  comment: 'Super smooth doorstep pickup in Indiranagar. The agent weighed my old laptops transparently and EcoPoints credited right after verification.',
                },
                {
                  id: 2,
                  full_name: 'Priya Nair',
                  rating: 5,
                  comment: 'Finally a trustworthy way to dispose of an old LED TV and printer without worrying about landfill dumping.',
                },
                {
                  id: 3,
                  full_name: 'Rohan Deshmukh',
                  rating: 5,
                  comment: 'Our office cleared two heavy printers effortlessly. Knowing only verified centres handle our e-waste gives real peace of mind.',
                },
              ]
          ).map((item) => (
            <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: item.rating || 5 }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">"{item.comment}"</p>
              </div>
              <p className="mt-5 text-sm font-bold text-emerald-950">— {item.full_name}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Got Questions?</span>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">Frequently Asked Questions</h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-emerald-600 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
