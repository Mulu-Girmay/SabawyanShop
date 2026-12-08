export default function SidePanel({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C2230]/40">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#DDD6C5] bg-white">
        <div className="flex items-center justify-between border-b border-[#DDD6C5] px-5 py-4">
          <h2 className="font-heading text-lg font-semibold text-[#1C2230]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] px-3 py-2 text-sm font-medium text-[#1C2230] hover:bg-[#EDE5D4]"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
