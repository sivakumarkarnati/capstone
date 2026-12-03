export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'emerald' }) {
  const accentClasses = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    forest: 'bg-emerald-950 text-emerald-300 border-emerald-900',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    sky: 'bg-sky-50 text-sky-700 border-sky-100',
  }[accent] || 'bg-emerald-50 text-emerald-700 border-emerald-100';

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${accentClasses}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
