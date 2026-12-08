import { useMemo, useState } from 'react';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const sameDayKey = (d) => {
  const dt = new Date(d);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
};

export default function Calendar({
  blockedRanges = [],
  bookedRanges = [],
  selectedStart = '',
  selectedEnd = '',
  onSelectDate,
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });

  const cells = useMemo(() => {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const list = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(new Date(Date.UTC(year, month, d)));
    }
    return list;
  }, [cursor]);

  const isDateInRanges = (date, ranges) => {
    const key = sameDayKey(date);
    return ranges.some((r) => {
      const s = sameDayKey(r.startDate);
      const e = sameDayKey(r.endDate);
      return key >= s && key <= e;
    });
  };

  const monthLabel = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() =>
            setCursor(new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - 1, 1)))
          }
          className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold"
        >
          Prev
        </button>
        <span className="font-heading text-sm font-semibold text-[#1C2230]">{monthLabel}</span>
        <button
          type="button"
          onClick={() =>
            setCursor(new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1)))
          }
          className="min-h-[44px] rounded-[8px] border border-[#DDD6C5] px-3 text-xs font-semibold"
        >
          Next
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#4A4F5B]">
        {DAYS.map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((date, idx) => {
          if (!date) return <div key={`empty-${idx}`} />;
          const key = sameDayKey(date);
          const booked = isDateInRanges(date, bookedRanges);
          const blocked = isDateInRanges(date, blockedRanges);
          const unavailable = booked || blocked;
          const isSelected =
            (selectedStart && key === selectedStart) ||
            (selectedEnd && key === selectedEnd) ||
            (selectedStart && selectedEnd && key >= selectedStart && key <= selectedEnd);

          let cls = 'border-[#DDD6C5] bg-white text-[#1C2230] hover:bg-[#E3E9F4]';
          if (booked) cls = 'border-[#DDD6C5] bg-[#D6ECEE] text-[#134B52] line-through cursor-not-allowed';
          else if (blocked) cls = 'border-[#DDD6C5] bg-[#EDE5D4] text-[#4A4F5B] line-through cursor-not-allowed';
          else if (isSelected) cls = 'border-[#1F2F5C] bg-[#1F2F5C] text-white font-semibold';

          return (
            <button
              key={key}
              type="button"
              disabled={unavailable || !onSelectDate}
              onClick={() => onSelectDate?.(key)}
              className={`min-h-[44px] rounded-[8px] border text-xs transition ${cls}`}
            >
              {date.getUTCDate()}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#4A4F5B]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#1F2F5C]" /> Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#D6ECEE]" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#EDE5D4]" /> Blocked / Buffer
        </span>
      </div>
    </div>
  );
}
