const BADGE_STYLES = {
  // Listing mode badges (exact SRS tokens)
  sale: 'bg-[#E3E9F4] text-[#1F2F5C]',
  buy: 'bg-[#E3E9F4] text-[#1F2F5C]',
  rent: 'bg-[#D6ECEE] text-[#134B52]',
  both: 'bg-[#D6ECEE] text-[#134B52]',
  custom: 'bg-[#F3E4C2] text-[#5E3C08]',

  // Success states (#2F7D6D)
  approved: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  completed: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  confirmed: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  settled: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  returned: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  resolved: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
  paid: 'bg-[#D6ECEE] text-[#134B52]',
  deposit_paid: 'bg-[#D6ECEE] text-[#134B52]',
  active: 'bg-[#E3E9F4] text-[#1F2F5C]',
  in_production: 'bg-[#E3E9F4] text-[#1F2F5C]',
  shipped: 'bg-[#E3E9F4] text-[#1F2F5C]',
  delivered: 'bg-[#E3E9F4] text-[#1F2F5C]',

  // Warning states (#8A5A12)
  pending: 'bg-[#F3E4C2] text-[#5E3C08]',
  pending_review: 'bg-[#F3E4C2] text-[#5E3C08]',
  requested: 'bg-[#F3E4C2] text-[#5E3C08]',
  marked_paid: 'bg-[#F3E4C2] text-[#5E3C08]',
  owed: 'bg-[#F3E4C2] text-[#5E3C08]',
  open: 'bg-[#F3E4C2] text-[#5E3C08]',
  under_review: 'bg-[#F3E4C2] text-[#5E3C08]',
  partly_kept: 'bg-[#F3E4C2] text-[#5E3C08]',

  // Danger states (#B3433F)
  cancelled: 'bg-[#F8E2E1] text-[#842926]',
  rejected: 'bg-[#F8E2E1] text-[#842926]',
  suspended: 'bg-[#F8E2E1] text-[#842926]',
  disputed: 'bg-[#F8E2E1] text-[#842926]',
};

const LABELS = {
  sale: 'Buy',
  both: 'Buy & Rent',
  rent: 'Rent',
  custom: 'Custom',
};

export default function StatusBadge({ status }) {
  const key = String(status || 'pending').toLowerCase();
  const cls = BADGE_STYLES[key] || 'bg-[#EDE5D4] text-[#1C2230]';
  const label = LABELS[key] || key.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center rounded-[8px] px-2.5 py-1 text-xs font-semibold capitalize ${cls}`}>
      {label}
    </span>
  );
}
