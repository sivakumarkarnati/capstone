const STATUS_STYLES = {
  'Booking Submitted': 'bg-slate-100 text-slate-700 border-slate-200',
  'Booking Confirmed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Pickup Agent Assigned': 'bg-sky-50 text-sky-700 border-sky-200',
  'Pickup in Progress': 'bg-amber-50 text-amber-800 border-amber-200',
  'Waste Collected': 'bg-teal-50 text-teal-800 border-teal-200',
  'Sent for Recycling': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Recycling Completed': 'bg-emerald-600 text-white border-emerald-700',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  in_review: 'bg-sky-50 text-sky-700 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}
