import StatusBadge from './StatusBadge';

export default function Badge({ tone, status, children }) {
  if (status) return <StatusBadge status={status} />;
  const map = {
    buy: 'bg-[#E3E9F4] text-[#1F2F5C]',
    rent: 'bg-[#D6ECEE] text-[#134B52]',
    custom: 'bg-[#F3E4C2] text-[#5E3C08]',
    success: 'bg-[#E3F1EE] text-[#1E564B] border border-[#2F7D6D]/30',
    warning: 'bg-[#F3E4C2] text-[#5E3C08]',
    danger: 'bg-[#F8E2E1] text-[#842926]',
    neutral: 'bg-[#EDE5D4] text-[#1C2230]',
  };
  return (
    <span className={`inline-flex items-center rounded-[8px] px-2.5 py-1 text-xs font-semibold ${map[tone] || map.neutral}`}>
      {children}
    </span>
  );
}
