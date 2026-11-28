import { BODY_GRID, BODY_MAIN, BODY_RAIL } from "./figures";

const BAR = "rounded-lg bg-white/10 motion-safe:animate-pulse";

/** Dark placeholder with the hero's footprint, so the white header stays legible. */
export function HeroSkeleton() {
  return (
    <div className="relative flex min-h-[min(100svh,940px)] bg-night">
      <p className="sr-only" role="status">
        Loading the property
      </p>
      <div aria-hidden className="wrap flex w-full flex-col justify-end pb-[clamp(28px,4vw,48px)] pt-[128px] md:pt-[176px]">
        <div className={`${BAR} h-3 w-56`} />
        <div className="mt-5 flex gap-2">
          <div className={`${BAR} h-[38px] w-36 rounded-full`} />
          <div className={`${BAR} h-[38px] w-32 rounded-full`} />
        </div>
        <div className={`${BAR} mt-7 h-[clamp(2.3rem,5vw,4.5rem)] w-[min(100%,40rem)]`} />
        <div className={`${BAR} mt-3 h-[clamp(2.3rem,5vw,4.5rem)] w-[min(80%,30rem)]`} />
        <div className={`${BAR} mt-7 h-4 w-72 max-w-full`} />
        <div className="mt-8 h-px bg-white/15" />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap gap-6">
            <div className={`${BAR} h-5 w-28`} />
            <div className={`${BAR} h-5 w-28`} />
            <div className={`${BAR} h-5 w-28`} />
          </div>
          <div className="flex gap-2.5">
            <div className={`${BAR} h-12 w-44 rounded-full`} />
            <div className={`${BAR} h-12 w-12 rounded-full`} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionSkeleton({ id, tall }: { id: string; tall?: boolean }) {
  // The ids match the real sections so a link such as #rent or #cash-flow
  // lands in the right place while the numbers are still loading.
  return (
    <div id={id}>
      <div className="skeleton h-3 w-36" />
      <div className="skeleton mt-5 h-9 w-[min(100%,30rem)]" />
      <div className="skeleton mt-3 h-9 w-[min(70%,22rem)]" />
      <div className={`skeleton mt-8 w-full rounded-card ${tall ? "h-[420px]" : "h-[300px]"}`} />
    </div>
  );
}

/** Mirrors the body: main column of sections plus the summary card. */
export function BodySkeleton() {
  return (
    <div className={BODY_GRID}>
      <p className="sr-only" role="status">
        Loading the estimate
      </p>
      <div aria-hidden className={BODY_RAIL}>
        <div className="card p-6 lg:p-7">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton mt-6 h-3 w-28" />
          <div className="skeleton mt-2 h-8 w-52" />
          <div className="skeleton mt-6 h-3 w-36" />
          <div className="skeleton mt-2 h-8 w-56" />
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="skeleton h-12" />
            <div className="skeleton h-12" />
          </div>
          <div className="skeleton mt-6 h-12 w-full rounded-xl" />
          <div className="skeleton mt-2.5 h-12 w-full rounded-xl" />
        </div>
      </div>
      <div aria-hidden className={BODY_MAIN}>
        <SectionSkeleton id="rent" tall />
        <SectionSkeleton id="cash-flow" tall />
        <SectionSkeleton id="demand" />
        <SectionSkeleton id="lease" />
        <SectionSkeleton id="upgrades" />
      </div>
    </div>
  );
}
