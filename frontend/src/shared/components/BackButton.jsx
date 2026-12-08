import { useNavigate } from 'react-router-dom';

export default function BackButton({ fallbackTo = '/', label = '', className = '' }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back to previous page"
      title="Back to previous page"
      className={`hidden min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#DDD6C5] bg-white px-2.5 text-sm font-medium text-[#1F2F5C] transition hover:bg-[#EDE5D4] md:inline-flex ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
      >
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
      </svg>
      {label && <span>{label}</span>}
    </button>
  );
}
