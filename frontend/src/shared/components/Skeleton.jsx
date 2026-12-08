export function SkeletonBlock({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-[8px] bg-[#EDE5D4] ${className}`} />;
}

export function CatalogSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading catalog">
      <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#DDD6C5] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonBlock key={i} className="h-11 w-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div key={i} className="overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-white p-4 space-y-3">
            <SkeletonBlock className="aspect-[4/3] w-full" />
            <SkeletonBlock className="h-4 w-1/3" />
            <SkeletonBlock className="h-5 w-3/4" />
            <SkeletonBlock className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2" aria-busy="true" aria-label="Loading detail">
      <div className="space-y-3">
        <SkeletonBlock className="aspect-[4/3] w-full rounded-[12px]" />
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((i) => <SkeletonBlock key={i} className="aspect-square w-full" />)}
        </div>
      </div>
      <div className="space-y-4">
        <SkeletonBlock className="h-6 w-1/3" />
        <SkeletonBlock className="h-9 w-3/4" />
        <SkeletonBlock className="h-24 w-full rounded-[12px]" />
        <SkeletonBlock className="h-11 w-full" />
        <SkeletonBlock className="h-11 w-full" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <SkeletonBlock className="h-9 w-48" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-[12px] border border-[#DDD6C5] bg-white p-5 space-y-2">
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="h-8 w-20" />
          </div>
        ))}
      </div>
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-5 space-y-3">
        <SkeletonBlock className="h-6 w-44" />
        {[1, 2, 3].map((i) => <SkeletonBlock key={i} className="h-12 w-full" />)}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 8 }) {
  return (
    <div
      className="w-full overflow-x-auto rounded-[12px] border border-[#DDD6C5] bg-white"
      aria-busy="true"
      aria-label="Loading table"
    >
      <div className="min-w-[540px] animate-pulse">
        {/* Subtle view & filter toolbar */}
        <div className="flex items-center justify-between border-b border-[#EDE5D4] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="h-3 w-12 rounded-full bg-[#DDD6C5]" />
            <div className="h-3 w-12 rounded-full bg-[#EDE5D4]" />
            <div className="h-3 w-10 rounded-full bg-[#EDE5D4]" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-16 rounded-full bg-[#EDE5D4]" />
            <div className="h-3 w-14 rounded-full bg-[#EDE5D4]" />
          </div>
        </div>

        {/* Column header row */}
        <div className="grid grid-cols-4 gap-4 border-b border-[#EDE5D4] bg-[#F6F1E7]/50 px-4 py-3">
          {[1, 2, 3, 4].map((col) => (
            <div key={col} className="flex items-center gap-2">
              <div className="h-3.5 w-3.5 shrink-0 rounded-[4px] bg-[#DDD6C5]" />
              <div className="h-2.5 w-20 rounded-full bg-[#DDD6C5]" />
            </div>
          ))}
        </div>

        {/* Aligned cell skeleton rows */}
        <div className="divide-y divide-[#EDE5D4]">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="grid grid-cols-4 items-center gap-4 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-3.5 shrink-0 rounded-[4px] bg-[#EDE5D4]" />
                <div className="h-2.5 w-24 rounded-full bg-[#EDE5D4]" />
              </div>
              <div>
                <div className="h-2.5 w-32 rounded-full bg-[#EDE5D4]" />
              </div>
              <div>
                <div className="h-2.5 w-20 rounded-full bg-[#EDE5D4]" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-3.5 shrink-0 rounded-full bg-[#EDE5D4]" />
                <div className="h-2.5 w-24 rounded-full bg-[#EDE5D4]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-6 space-y-4" aria-busy="true" aria-label="Loading form">
      <SkeletonBlock className="h-7 w-1/3" />
      <SkeletonBlock className="h-11 w-full" />
      <SkeletonBlock className="h-11 w-full" />
      <SkeletonBlock className="h-28 w-full" />
      <SkeletonBlock className="h-11 w-40" />
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr]" aria-busy="true" aria-label="Loading chat">
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-3 space-y-2">
        {[1, 2, 3, 4].map((i) => <SkeletonBlock key={i} className="h-14 w-full" />)}
      </div>
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-4 space-y-3">
        <SkeletonBlock className="h-12 w-2/3" />
        <SkeletonBlock className="ml-auto h-12 w-1/2" />
        <SkeletonBlock className="h-20 w-3/4" />
      </div>
    </div>
  );
}

export function AuthSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading form">
      <SkeletonBlock className="h-8 w-40" />
      <SkeletonBlock className="h-11 w-full" />
      <SkeletonBlock className="h-11 w-full" />
      <SkeletonBlock className="h-11 w-full" />
    </div>
  );
}
