import { useState } from 'react';

export default function CollapsibleSection({
  title,
  defaultOpen = false,
  activeLabel = '',
  children,
  className = '',
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`border-t border-[#EDE5D4] pt-2 first:border-t-0 first:pt-0 ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[8px] px-1 text-left text-xs font-semibold text-[#1C2230] hover:bg-[#F6F1E7]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span>{title}</span>
          {activeLabel && (
            <span className="truncate rounded-full bg-[#E3E9F4] px-2 py-0.5 text-[11px] font-medium text-[#1F2F5C]">
              {activeLabel}
            </span>
          )}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-4 w-4 shrink-0 text-[#4A4F5B] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && <div className="pb-2 pt-2">{children}</div>}
    </div>
  );
}
