export default function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2230]/45 p-4"
    >
      <div className="w-full max-w-lg rounded-[12px] border border-[#DDD6C5] bg-white p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#EDE5D4] pb-3">
          <h2 className="font-heading text-lg font-semibold text-[#1C2230]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold text-[#1C2230] hover:bg-[#EDE5D4]"
          >
            Close
          </button>
        </div>
        <div className="text-sm text-[#1C2230]">{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[#EDE5D4] pt-4">{footer}</div>}
      </div>
    </div>
  );
}
