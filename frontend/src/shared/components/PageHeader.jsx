import BackButton from './BackButton';

export default function PageHeader({ title, subtitle, actions, hideBack = false, backTo = '/' }) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-[#DDD6C5] pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {!hideBack && <BackButton fallbackTo={backTo} />}
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-[#1C2230] sm:text-3xl">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-[#4A4F5B]">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
