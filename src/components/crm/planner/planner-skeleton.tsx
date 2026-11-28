/** Placeholder with the same footprint as the planner while the portfolio loads. */
export function PlannerSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading the budget planner
      </p>
      <div aria-hidden>
        <section className="pb-[clamp(64px,8vw,112px)] pt-[clamp(56px,7vw,104px)]">
          <div className="wrap grid gap-x-[clamp(32px,5vw,88px)] gap-y-14 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="skeleton h-3 w-32" />
              <div className="skeleton mt-8 h-12 w-full max-w-[26rem]" />
              <div className="skeleton mt-3 h-12 w-3/4 max-w-[20rem]" />
              <div className="mt-8 flex flex-wrap gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-[38px] w-24 rounded-full" />
                ))}
              </div>
              <hr className="hairline my-9" />
              <div className="skeleton h-3 w-40" />
              <div className="mt-5 flex flex-wrap gap-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton h-[38px] w-36 rounded-full" />
                ))}
              </div>
              <div className="skeleton mt-5 h-3 w-full max-w-[30rem]" />
              <hr className="hairline mt-9" />
              <div className="skeleton my-6 h-4 w-64 max-w-full" />
              <hr className="hairline" />
            </div>
            <div className="min-w-0 lg:col-span-7">
              <div className="rounded-panel bg-mist p-[clamp(24px,3.4vw,48px)]">
                <div className="skeleton h-3 w-56 max-w-full" />
                <div className="skeleton mt-8 h-10 w-full max-w-[30rem]" />
                <div className="skeleton mt-3 h-10 w-2/3 max-w-[22rem]" />
                <div className="skeleton mt-7 h-4 w-full" />
                <div className="skeleton mt-2.5 h-4 w-5/6" />
                <div className="mt-10 grid gap-x-8 gap-y-7 border-t border-line pt-8 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i}>
                      <div className="skeleton h-8 w-48 max-w-full" />
                      <div className="skeleton mt-2.5 h-3 w-32" />
                    </div>
                  ))}
                </div>
                <div className="skeleton mt-10 h-12 w-56 max-w-full rounded-xl" />
              </div>
            </div>
          </div>
        </section>

        <section className="pb-[clamp(72px,9vw,128px)]">
          <div className="wrap">
            <div className="skeleton h-3 w-36" />
            <div className="skeleton mt-6 h-11 w-full max-w-[34rem]" />
            <div className="mt-12 border-t border-line">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="border-b border-line py-7">
                  <div className="skeleton h-7 w-44 rounded-full" />
                  <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
                    <div className="flex items-center gap-5">
                      <div className="skeleton h-[84px] w-28 flex-none rounded-[14px]" />
                      <div className="min-w-0 flex-1">
                        <div className="skeleton h-5 w-full max-w-[18rem]" />
                        <div className="skeleton mt-2.5 h-3 w-40" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3">
                      {[0, 1, 2, 3, 4, 5].map((j) => (
                        <div key={j} className="skeleton h-10" />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
