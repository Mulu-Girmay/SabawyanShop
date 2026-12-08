export default function FormErrorBanner({ error, fieldErrors = {}, className = '' }) {
  const fieldList = Object.entries(fieldErrors).filter(([, v]) => Boolean(v));
  if (!error && fieldList.length === 0) return null;

  return (
    <div
      role="alert"
      className={`rounded-[8px] border border-[#B3433F] bg-[#FDF4F3] p-3 text-sm text-[#7E2926] ${className}`}
    >
      {error && <p className="font-medium">{error}</p>}
      {fieldList.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs">
          {fieldList.map(([field, msg]) => (
            <li key={field}>
              <span className="font-semibold capitalize">{field.replace(/([A-Z])/g, ' $1')}:</span> {msg}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
