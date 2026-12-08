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

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-4 space-y-3" aria-busy="true" aria-label="Loading table">
      <SkeletonBlock className="h-10 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBlock key={i} className="h-12 w-full" />
      ))}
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
