import { useId } from 'react';

export default function Input({
  label,
  id,
  error,
  hint,
  as = 'input',
  className = '',
  ...props
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const baseClass = `w-full rounded-[8px] border bg-white px-3 text-sm text-[#1C2230] placeholder:text-[#4A4F5B]/70 focus:border-[#1F2F5C] focus:outline-none ${
    error ? 'border-[#B3433F] bg-[#FFFDFD]' : 'border-[#DDD6C5]'
  } ${as === 'textarea' ? 'min-h-[96px] py-2.5' : 'min-h-[44px]'} ${className}`;

  const Element = as === 'textarea' ? 'textarea' : 'input';

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-xs font-semibold text-[#1C2230]">
          {label}
        </label>
      )}
      <Element
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={baseClass}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-[#4A4F5B]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-[#B3433F]">
          {error}
        </p>
      )}
    </div>
  );
}
