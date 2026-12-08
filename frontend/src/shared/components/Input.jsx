import { useId } from 'react';

export default function Input({
  label,
  id,
  error,
  hint,
  className = '',
  ...props
}) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`min-h-[44px] w-full rounded-[8px] border bg-white px-3 text-sm text-[#1C2230] placeholder:text-[#4A4F5B]/70 focus:border-[#1F2F5C] focus:outline-none ${
          error ? 'border-[#B3433F]' : 'border-[#DDD6C5]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-[#4A4F5B]">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-[#B3433F]">{error}</p>}
    </div>
  );
}
