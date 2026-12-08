const COLORS = {
  approved: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-emerald-100 text-emerald-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  settled: 'bg-emerald-100 text-emerald-800',
  returned: 'bg-emerald-100 text-emerald-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  paid: 'bg-teal-100 text-teal-800',
  deposit_paid: 'bg-teal-100 text-teal-800',
  active: 'bg-sky-100 text-sky-800',
  in_production: 'bg-sky-100 text-sky-800',
  shipped: 'bg-sky-100 text-sky-800',
  delivered: 'bg-indigo-100 text-indigo-800',
  pending: 'bg-amber-100 text-amber-800',
  pending_review: 'bg-amber-100 text-amber-800',
  requested: 'bg-amber-100 text-amber-800',
  marked_paid: 'bg-amber-100 text-amber-800',
  owed: 'bg-amber-100 text-amber-800',
  open: 'bg-amber-100 text-amber-800',
  under_review: 'bg-amber-100 text-amber-800',
  partly_kept: 'bg-orange-100 text-orange-800',
  cancelled: 'bg-rose-100 text-rose-800',
  rejected: 'bg-rose-100 text-rose-800',
  suspended: 'bg-rose-100 text-rose-800',
  disputed: 'bg-rose-100 text-rose-800',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'pending').toLowerCase();
  const cls = COLORS[key] || 'bg-stone-100 text-stone-700';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {key.replace(/_/g, ' ')}
    </span>
  );
}
