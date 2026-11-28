/** Chips and table placeholder, shown while the selection is being worked out. */
export function CompareTableSkeleton() {
  return (
    <div aria-hidden>
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2">
        {[3, 5].map((count) => (
          <div key={count}>
            <div className="skeleton h-3 w-36" />
            <div className="mt-4 flex flex-wrap gap-2">
              {Array.from({ length: count }, (_, i) => (
                <div key={i} className="skeleton h-[38px] w-32 rounded-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="card mt-10 overflow-hidden">
        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] sm:grid-cols-[11.5rem_repeat(3,minmax(0,1fr))]">
          <div className="border-r border-line" />
          {[0, 1, 2].map((i) => (
            <div key={i} className={`p-4 sm:p-6 ${i > 0 ? "hidden sm:block" : ""}`}>
              <div className="skeleton aspect-[4/3] rounded-[16px]" />
              <div className="skeleton mt-4 h-3 w-24" />
              <div className="skeleton mt-3 h-5 w-full" />
              <div className="skeleton mt-2 h-5 w-2/3" />
            </div>
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="grid grid-cols-[7.5rem_minmax(0,1fr)] border-t border-line sm:grid-cols-[11.5rem_repeat(3,minmax(0,1fr))]"
          >
            <div className="border-r border-line px-3 py-5 sm:px-6">
              <div className="skeleton h-3 w-full max-w-[6rem]" />
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className={`px-4 py-5 sm:px-6 ${i > 0 ? "hidden sm:block" : ""}`}>
                <div className="skeleton h-5 w-36 max-w-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Placeholder with the same footprint as the comparison while the properties load. */
export function CompareSkeleton() {
  return (
    <section className="section">
      <div className="wrap">
        <p role="status" className="sr-only">
          Loading the comparison
        </p>
        <div aria-hidden>
          <div className="skeleton h-3 w-28" />
          <div className="skeleton mt-6 h-11 w-full max-w-[36rem]" />
          <div className="skeleton mt-6 h-4 w-full max-w-[40rem]" />
          <div className="skeleton mt-2.5 h-4 w-2/3 max-w-[28rem]" />
        </div>
        <div className="mt-12">
          <CompareTableSkeleton />
        </div>
      </div>
    </section>
  );
}
