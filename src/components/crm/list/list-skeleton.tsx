import { PropertyCardSkeleton } from "@/components/ui/property-card";

/** Shared with the live grid so the skeleton and the results line up exactly. */
export const GRID_CLASS = "grid grid-cols-1 gap-x-7 gap-y-14 md:grid-cols-2 xl:grid-cols-3";

export function CardGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div aria-hidden className={GRID_CLASS}>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i}>
          <PropertyCardSkeleton />
          <div className="mt-4 flex items-center justify-between">
            <div className="skeleton h-5 w-28" />
            <div className="skeleton h-4 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div aria-hidden className="border-b border-line bg-mist">
      <div className="wrap py-[clamp(40px,5.5vw,72px)]">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton mt-5 h-8 w-[min(28rem,85%)]" />
        <div className="mt-9 grid grid-cols-2 gap-px border-y border-line bg-line lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`bg-mist py-6 lg:py-8 ${i % 2 === 1 ? "pl-5" : ""} ${i > 0 ? "lg:pl-8" : ""}`}>
              <div className="skeleton h-8 w-[min(9rem,80%)]" />
              <div className="skeleton mt-3 h-3 w-24" />
            </div>
          ))}
        </div>
        <div className="skeleton mt-6 h-3 w-[min(22rem,90%)]" />
      </div>
    </div>
  );
}

/**
 * Placeholder for the heading, filter panel and results while the list loads.
 * It carries the same `#properties` anchor as the real list, so a link such as
 * /crm?view=portfolio#properties lands in the right place before the data arrives.
 */
export function ListSkeleton() {
  return (
    <div aria-hidden id="properties" className="section pt-[clamp(56px,6.5vw,96px)]">
      <div className="wrap">
        <div className="skeleton h-3 w-28" />
        <div className="skeleton mt-5 h-10 w-[min(26rem,85%)]" />
        <div className="skeleton mt-3 h-10 w-[min(20rem,65%)]" />

        <div className="mt-10 rounded-panel border border-line p-5 sm:p-7 lg:p-8">
          <div className="skeleton h-3 w-12" />
          <div className="mt-3 flex flex-wrap gap-2">
            {["w-16", "w-32", "w-36", "w-24"].map((w) => (
              <div key={w} className={`skeleton h-[38px] rounded-full ${w}`} />
            ))}
          </div>
          <div className="mt-6 grid gap-x-4 gap-y-5 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
            {[0, 1, 2].map((i) => (
              <div key={i} className={i === 0 ? "sm:col-span-2 lg:col-span-1" : undefined}>
                <div className="skeleton h-3 w-20" />
                <div className="skeleton mt-3 h-12 rounded-[12px]" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex min-h-[59px] items-center border-b border-line pb-5">
          <div className="skeleton h-4 w-32" />
        </div>
        <div className="mt-10">
          <CardGridSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Suspense fallback for the whole page body under the hero. */
export function CrmSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading your properties</span>
      <SummarySkeleton />
      <ListSkeleton />
    </div>
  );
}
