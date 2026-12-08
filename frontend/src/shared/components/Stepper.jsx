export default function Stepper({ steps = [], currentIndex = 0 }) {
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Progress steps">
      {steps.map((step, idx) => {
        const label = typeof step === 'string' ? step : step.label;
        const done = idx < currentIndex;
        const current = idx === currentIndex;

        let cls = 'bg-[#E3E9F4] text-[#4A4F5B]';
        if (done) cls = 'bg-[#1F2F5C] text-white';
        if (current) cls = 'bg-[#3B5B92] text-white';

        return (
          <li
            key={label}
            aria-current={current ? 'step' : undefined}
            className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1 text-xs font-semibold ${cls}`}
          >
            {idx + 1} {label}
          </li>
        );
      })}
    </ol>
  );
}
