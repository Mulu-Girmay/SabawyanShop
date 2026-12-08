import { formatETB, formatCurrency } from '../utils/formatters';
import { useI18n } from '../../app/providers/I18nProvider';

export default function PriceTag({ amount, suffix = '', className = '' }) {
  const { currency } = useI18n();
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-1.5 ${className}`}>
      <span className="font-semibold text-stone-900">
        {formatETB(amount)}
        {suffix}
      </span>
      {currency && currency !== 'ETB' && (
        <span className="text-xs text-stone-500">
          (~{formatCurrency(amount, currency)})
        </span>
      )}
    </span>
  );
}
