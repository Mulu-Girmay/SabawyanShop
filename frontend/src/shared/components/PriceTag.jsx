import { formatETB, formatCurrency } from '../utils/formatters';
import { useI18n } from '../../shared/hooks/useI18n';

export default function PriceTag({ amount, suffix = '', className = '' }) {
  const { currency } = useI18n();
  const hasPrice = amount !== null && amount !== undefined && !Number.isNaN(Number(amount));

  return (
    <span className={`inline-flex flex-wrap items-baseline gap-1.5 ${className}`}>
      <span className="font-semibold text-[#1C2230]">
        {hasPrice ? `${formatETB(amount)}${suffix}` : `[ETB PRICE]${suffix}`}
      </span>
      {hasPrice && currency && currency !== 'ETB' && (
        <span className="text-xs text-[#4A4F5B]">
          (~{formatCurrency(amount, currency)})
        </span>
      )}
    </span>
  );
}
