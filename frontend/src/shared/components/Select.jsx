import { useId } from 'react';

export default function Select({
  label,
  id,
  error,
  hint,
  options = [],
  children,
  className = '',
  ...props
}) {
  const autoId = useId();
  const selectId = id || autoId;
  const errorId = `${selectId}-error`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-[44px] w-full rounded-[8px] border bg-white px-3 text-sm text-[#1C2230] focus:border-[#1F2F5C] focus:outline-none ${
          error ? 'border-[#B3433F] bg-[#FFFDFD]' : 'border-[#DDD6C5]'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {hint && !error && <p className="mt-1 text-xs text-[#4A4F5B]">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-[#B3433F]">
          {error}
        </p>
      )}
    </div>
  );
}
