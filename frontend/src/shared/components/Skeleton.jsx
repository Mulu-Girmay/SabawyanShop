export function SkeletonBlock({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-[8px] bg-[#EDE5D4] ${className}`} />;
}

/**
 * Product card grid matching Home, Catalog, Collection, and Wishlist grids.
 */
export function CatalogSkeleton({ showFilters = false, count = 8 }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading listings">
      {showFilters && (
        <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-[#DDD6C5] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonBlock key={i} className="h-11 w-full" />
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="space-y-3 overflow-hidden rounded-[12px] border border-[#DDD6C5] bg-white p-4">
            <SkeletonBlock className="aspect-[4/3] w-full" />
            <div className="flex items-center justify-between gap-2">
              <SkeletonBlock className="h-4 w-16 rounded-full" />
              <SkeletonBlock className="h-4 w-12" />
            </div>
            <SkeletonBlock className="h-5 w-4/5" />
            <SkeletonBlock className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Seller storefront page: PageHeader + shop stats card + listings grid.
 */
export function SellerShopSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading seller shop">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-56" />
          <SkeletonBlock className="h-4 w-72" />
        </div>
        <SkeletonBlock className="h-11 w-44" />
      </div>
      <div className="flex flex-wrap gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4">
        <SkeletonBlock className="h-6 w-24 rounded-full" />
        <SkeletonBlock className="h-6 w-28 rounded-full" />
        <SkeletonBlock className="h-6 w-20" />
        <SkeletonBlock className="h-6 w-20" />
      </div>
      <CatalogSkeleton count={4} />
    </div>
  );
}

/**
 * Product listing detail page: gallery + thumbnails + purchase/rental panel.
 */
export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2" aria-busy="true" aria-label="Loading listing">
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

/**
 * Workflow & case detail layout (Orders, Rentals, Custom Requests, Disputes):
 * PageHeader + horizontal stepper + 2-column main cards & sidebar summary.
 */
export function CaseDetailSkeleton({ withStepper = true }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading details">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-48" />
          <SkeletonBlock className="h-4 w-64" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-7 w-24 rounded-full" />
          <SkeletonBlock className="h-10 w-32" />
        </div>
      </div>

      {withStepper && (
        <div className="grid grid-cols-3 gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <SkeletonBlock className="h-7 w-7 shrink-0 rounded-full" />
              <SkeletonBlock className="h-3.5 w-20" />
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
            <SkeletonBlock className="h-6 w-44" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-5/6" />
            <div className="grid gap-3 border-t border-[#EDE5D4] pt-3 sm:grid-cols-2">
              <SkeletonBlock className="h-14 w-full" />
              <SkeletonBlock className="h-14 w-full" />
            </div>
          </div>
          <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
            <SkeletonBlock className="h-6 w-48" />
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-11 w-full" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
            <SkeletonBlock className="h-5 w-36" />
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-6 w-28" />
            <SkeletonBlock className="h-11 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Rental booking & seller availability calendar layout.
 */
export function BookingCalendarSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading availability calendar">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-56" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-6 w-36" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-9 w-9" />
              <SkeletonBlock className="h-9 w-9" />
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <SkeletonBlock key={i} className="aspect-square w-full" />
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
          <SkeletonBlock className="h-6 w-40" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-11 w-full" />
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Payment instructions & settlement marking layout.
 */
export function PaymentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading payment instructions">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-52" />
        <SkeletonBlock className="h-4 w-80" />
      </div>
      <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
        <SkeletonBlock className="h-5 w-60" />
        <SkeletonBlock className="h-16 w-full" />
        <SkeletonBlock className="h-16 w-full" />
      </div>
      <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
        <SkeletonBlock className="h-5 w-44" />
        <SkeletonBlock className="h-11 w-full" />
        <SkeletonBlock className="h-11 w-44" />
      </div>
    </div>
  );
}

/**
 * Cart page: grouped item cards on the left + Order Summary sidebar.
 */
export function CartSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]" aria-busy="true" aria-label="Loading cart">
      <div className="space-y-4">
        {[1, 2].map((g) => (
          <div key={g} className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
            <SkeletonBlock className="h-4 w-28" />
            {[1, 2].map((item) => (
              <div key={item} className="flex items-center justify-between gap-4 border-t border-[#EDE5D4] pt-3">
                <div className="space-y-2">
                  <SkeletonBlock className="h-5 w-48" />
                  <SkeletonBlock className="h-4 w-24" />
                </div>
                <div className="flex items-center gap-2">
                  <SkeletonBlock className="h-11 w-11" />
                  <SkeletonBlock className="h-6 w-8" />
                  <SkeletonBlock className="h-11 w-11" />
                  <SkeletonBlock className="h-11 w-20" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="h-fit space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
        <SkeletonBlock className="h-6 w-36" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-2/3" />
        <SkeletonBlock className="h-11 w-full" />
      </div>
    </div>
  );
}

/**
 * Checkout page: PageHeader + delivery/payment form card + Order Summary sidebar.
 */
export function CheckoutSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading checkout">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-36" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
          <SkeletonBlock className="h-11 w-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SkeletonBlock className="h-11 w-full" />
            <SkeletonBlock className="h-11 w-full" />
          </div>
          <SkeletonBlock className="h-24 w-full" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
        <div className="h-fit space-y-4 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
          <SkeletonBlock className="h-6 w-36" />
          <SkeletonBlock className="h-14 w-full" />
          <SkeletonBlock className="h-6 w-28" />
          <SkeletonBlock className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Stacked summary cards or compact 3-column taxonomy grid (vs real <Table /> pages).
 */
export function CardListSkeleton({ rows = 4, variant = 'list' }) {
  if (variant === 'grid') {
    return (
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy="true"
        aria-label="Loading items"
      >
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between rounded-[12px] border border-[#DDD6C5] bg-white p-4">
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-3 w-20" />
            </div>
            <SkeletonBlock className="h-4 w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <SkeletonBlock className="h-5 w-32" />
              <SkeletonBlock className="h-5 w-20 rounded-full" />
            </div>
            <SkeletonBlock className="h-3.5 w-60 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-5 w-20" />
            <SkeletonBlock className="h-10 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Profile & settings layout: PageHeader + Tabs bar + Form card.
 */
export function ProfileSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading profile">
      <div className="space-y-2">
        <SkeletonBlock className="h-8 w-44" />
        <SkeletonBlock className="h-4 w-72" />
      </div>
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonBlock key={i} className="h-10 w-28" />
        ))}
      </div>
      <FormSkeleton />
    </div>
  );
}

/**
 * Editorial / policy content card layout (Help & policy pages).
 */
export function ArticleSkeleton() {
  return (
    <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-6" aria-busy="true" aria-label="Loading article">
      <SkeletonBlock className="h-6 w-52" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-11/12" />
      <SkeletonBlock className="h-4 w-5/6" />
      <SkeletonBlock className="h-4 w-3/4" />
    </div>
  );
}

/**
 * Admin user or seller detail layout: PageHeader + stats/override card + activity/ledger list.
 */
export function AdminEntitySkeleton({ withStats = false }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading account summary">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <SkeletonBlock className="h-8 w-48" />
          <SkeletonBlock className="h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <SkeletonBlock className="h-7 w-20 rounded-full" />
          <SkeletonBlock className="h-10 w-28" />
        </div>
      </div>
      {withStats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
              <SkeletonBlock className="h-4 w-20" />
              <SkeletonBlock className="h-8 w-14" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
          <SkeletonBlock className="h-11 w-60" />
          <SkeletonBlock className="h-11 w-36" />
        </div>
      )}
      <div className="space-y-3 rounded-[12px] border border-[#DDD6C5] bg-white p-5">
        <SkeletonBlock className="h-6 w-40" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-10 w-full" />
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
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[270px_1fr]" aria-busy="true" aria-label="Loading chat">
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-3 space-y-2">
        {[1, 2, 3, 4].map((i) => <SkeletonBlock key={i} className="h-14 w-full" />)}
      </div>
      <div className="rounded-[12px] border border-[#DDD6C5] bg-white p-4 space-y-3">
        <SkeletonBlock className="h-12 w-full" />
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
