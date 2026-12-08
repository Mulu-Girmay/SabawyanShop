export default function Tabs({ tabs = [], active, onChange }) {
  return (
    <div role="tablist" className="mb-6 flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const isSelected = active === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isSelected}
            onClick={() => onChange(tab.id)}
            className={`min-h-[44px] rounded-[8px] px-4 text-sm font-semibold transition ${
              isSelected
                ? 'bg-[#1F2F5C] text-white'
                : 'border border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#EDE5D4]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
