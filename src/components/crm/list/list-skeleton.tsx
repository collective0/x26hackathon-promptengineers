import { PropertyCardSkeleton } from "@/components/ui/property-card";

/** Shared with the live grid so the skeleton and the results line up exactly. */
export const GRID_CLASS = "grid grid-cols-1 gap-x-7 gap-y-14 md:grid-cols-2 xl:grid-cols-3";

/**
 * A bar exactly one text line tall (the transparent border leaves a little air
 * between stacked lines). Placed inside a wrapper that carries the real
 * element's type classes, it reserves the same height as the text it stands in
 * for, so the page does not jump when the data arrives.
 */
const BAR = "skeleton h-[1lh] border-y-[3px] border-transparent bg-clip-padding";

/** An eyebrow sits on a full line of body text, so its placeholder is centred in one. */
const EYEBROW = "flex h-[1lh] items-center";

export function CardGridSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div aria-hidden className={GRID_CLASS}>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i}>
          <PropertyCardSkeleton />
          <div className="mt-4 flex h-9 items-center justify-between">
            <div className="skeleton h-5 w-28" />
            <div className="skeleton h-4 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Same cell layout as the four figures in PortfolioSummary. */
const SUMMARY_CELLS = [
  "pr-4 lg:pr-8",
  "pl-5 lg:px-8",
  "col-span-2 lg:col-span-1 lg:px-8",
  "col-span-2 lg:col-span-1 lg:pl-8",
];

/** Mirrors PortfolioSummary block for block: heading row, four figures, note. */
function SummarySkeleton() {
  return (
    <div aria-hidden className="border-b border-line bg-mist">
      <div className="wrap py-[clamp(40px,5.5vw,72px)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className={EYEBROW}>
              <div className="skeleton h-[13px] w-32" />
            </div>
            <div className="mt-4 text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.18]">
              <div className={`${BAR} w-[min(34rem,100%)]`} />
              <div className={`${BAR} w-2/5 sm:hidden`} />
            </div>
          </div>
          <div className="skeleton h-12 w-[min(19rem,100%)] flex-none rounded-full" />
        </div>

        <div className="mt-9 grid grid-cols-2 gap-px border-y border-line bg-line lg:grid-cols-[0.7fr_1fr_1.7fr_0.9fr]">
          {SUMMARY_CELLS.map((cell) => (
            <div key={cell} className={`bg-mist py-6 lg:py-8 ${cell}`}>
              <div className="text-[clamp(1.5rem,2.2vw,2.25rem)] leading-[1.15]">
                <div className={`${BAR} w-[min(8rem,70%)]`} />
              </div>
              <div className="mt-2 text-[0.8125rem] leading-[1.5]">
                <div className={`${BAR} w-28`} />
              </div>
            </div>
          ))}
        </div>

        {/* The note wraps to more lines on narrow screens; the source line joins its row from lg. */}
        <div className="mt-6 text-[0.8125rem] leading-[1.5]">
          <div className={`${BAR} w-full max-w-[46rem]`} />
          <div className={`${BAR} w-3/5 max-w-[30rem]`} />
          <div className={`${BAR} hidden w-2/5 max-w-[20rem] lg:max-xl:block`} />
          <div className={`${BAR} w-4/5 sm:hidden`} />
          <div className={`${BAR} w-1/3 sm:hidden`} />
          <div className="mt-2 lg:hidden">
            <div className={`${BAR} w-[min(26rem,90%)]`} />
            <div className={`${BAR} w-2/5 sm:hidden`} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Placeholder for the heading, filter panel and results while the list loads.
 * It mirrors the real section block for block and carries the same
 * `#properties` anchor, so a link such as /crm?view=portfolio#properties lands
 * in the right place before the data arrives.
 */
export function ListSkeleton() {
  return (
    <div aria-hidden id="properties" className="section pt-[clamp(56px,6.5vw,96px)]">
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="min-w-0">
            <div className={EYEBROW}>
              <div className="skeleton h-[13px] w-28" />
            </div>
            <div className="h-section mt-4">
              <div className={`${BAR} w-[7.4em] max-w-full`} />
              <div className={`${BAR} w-[6.2em] max-w-full`} />
            </div>
          </div>
          <div className="lead w-full lg:max-w-[30rem]">
            <div className={`${BAR} w-full`} />
            <div className={`${BAR} w-11/12`} />
            <div className={`${BAR} w-full md:max-lg:hidden`} />
            <div className={`${BAR} w-1/3 sm:max-xl:hidden`} />
          </div>
        </div>

        <div className="mt-10 rounded-panel border border-line p-5 sm:p-7 lg:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
            <div>
              <div className="skeleton h-[11px] w-10" />
              <div className="mt-3 flex flex-wrap gap-2">
                {["w-[75px]", "w-[132px]", "w-[145px]", "w-[116px]"].map((w) => (
                  <div key={w} className={`skeleton h-[38px] rounded-full ${w}`} />
                ))}
              </div>
            </div>
            <div>
              <div className="skeleton h-[11px] w-16" />
              <div className="mt-3 flex flex-wrap gap-2">
                {["w-[108px]", "w-[152px]"].map((w) => (
                  <div key={w} className={`skeleton h-[38px] rounded-full ${w}`} />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-x-4 gap-y-5 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
            {[0, 1, 2].map((i) => (
              <div key={i} className={i === 0 ? "sm:col-span-2 lg:col-span-1" : undefined}>
                <div className="skeleton h-[11px] w-20" />
                <div className="skeleton mt-3 h-12 rounded-[12px]" />
              </div>
            ))}
          </div>

          {/* The lease-and-sublet line, which the default view shows. */}
          <div className="mt-6 border-t border-line pt-5 text-[0.8125rem] leading-[1.5]">
            <div className={`${BAR} w-full max-w-[56rem]`} />
            <div className={`${BAR} w-2/3 xl:hidden`} />
            <div className={`${BAR} w-1/3 sm:hidden`} />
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
