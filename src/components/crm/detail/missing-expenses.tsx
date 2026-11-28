"use client";

import { TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type Ref } from "react";
import { usePrefersReducedMotion } from "@/lib/use-mounted";
import { justTraversedHistory } from "./nav-intent";

type CalloutProps = { items: string[]; lit?: boolean; ref?: Ref<HTMLDivElement> };

function Callout({ items, lit = false, ref }: CalloutProps) {
  return (
    <div
      ref={ref}
      id="missing"
      tabIndex={-1}
      className={`rounded-card bg-sand p-6 text-[#5a3f23] outline-none transition-shadow duration-700 ease-out-soft sm:p-7 ${
        lit ? "shadow-[0_0_0_4px_var(--color-bronze)]" : "shadow-[0_0_0_0_rgba(143,106,67,0)]"
      }`}
    >
      <h3 className="h-card flex items-center gap-2.5 text-[#3f2b16]">
        <TriangleAlert className="h-5 w-5 flex-none text-bronze" strokeWidth={1.8} aria-hidden />
        Missing from this estimate
      </h3>
      {items.length ? (
        <>
          <p className="mt-2 text-[0.95rem]">
            Nothing below is in the numbers above yet. Fill these in before relying on the cash flow.
          </p>
          <ul className="mt-4 space-y-2.5 text-[1rem] text-[#3f2b16]">
            {items.map((item) => (
              <li key={item} className="flex gap-3">
                <span aria-hidden className="mt-[0.7em] h-1.5 w-1.5 flex-none rounded-full bg-bronze" />
                {item}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-[0.95rem]">No expense lines are flagged as missing for this property.</p>
      )}
    </div>
  );
}

/** Reads ?focus=missing (used by a voice command) and points at the callout. */
function FocusAwareCallout({ items }: { items: string[] }) {
  const focused = useSearchParams().get("focus") === "missing";
  const reduceMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    if (!focused || justTraversedHistory()) return;
    // Wait for the section to finish arriving before moving the page.
    const start = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      el.focus({ preventScroll: true });
      setLit(true);
      // Not cleared on cleanup, so the ring always switches off again.
      window.setTimeout(() => setLit(false), 6000);
    }, 450);
    return () => window.clearTimeout(start);
  }, [focused, reduceMotion]);

  return <Callout ref={ref} items={items} lit={lit && focused} />;
}

/** Sand callout listing what the estimate has no figure for yet. */
export function MissingExpenses({ items }: { items: string[] }) {
  return (
    <Suspense fallback={<Callout items={items} />}>
      <FocusAwareCallout items={items} />
    </Suspense>
  );
}
