"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Scale } from "lucide-react";
import { startTransition, useId, useOptimistic } from "react";
import type { Property, SourceRef } from "@/contracts/property";
import { Reveal } from "@/components/ui/reveal";
import { SourceNote } from "@/components/ui/source-note";
import { DEFAULT_ASSUMPTIONS } from "@/lib/finance";
import { MAX_COMPARE, useCompare } from "@/lib/store";
import { useMounted } from "@/lib/use-mounted";
import { CHIP, upperFirst } from "../planner/text";
import { CompareTableSkeleton } from "./compare-skeleton";
import { CompareTable } from "./compare-table";
import { compareHref } from "./query";

type Props = {
  properties: Property[];
  /** Ids named in the address, or null when it names none. */
  linkedIds: string[] | null;
  source: SourceRef;
};

const chipName = (p: Property) => upperFirst(p.nickname.replace(/^the\s+/i, ""));
const chipClass = `${CHIP} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`;

/**
 * Side-by-side comparison. The selection comes from the address when it names
 * properties, otherwise from the compare list kept in this browser, otherwise
 * from the properties the visitor owns. Changing it rewrites the address, so
 * every comparison can be shared or opened by the assistant.
 */
export function Compare({ properties, linkedIds, source }: Props) {
  const router = useRouter();
  const mounted = useMounted();
  const tray = useCompare();
  const uid = useId();
  const [ids, showIds] = useOptimistic(linkedIds);

  const resolve = (list: string[]) => {
    const found: Property[] = [];
    for (const id of list) {
      const match = properties.find((p) => p.id === id || p.slug === id);
      if (match && !found.includes(match)) found.push(match);
      if (found.length === MAX_COMPARE) break;
    }
    return found;
  };

  const fromLink = ids ? resolve(ids) : [];
  // `?ids=` with nothing after it is a deliberate empty selection; ids that match nothing are ignored.
  const explicit = ids !== null && (fromLink.length > 0 || ids.length === 0);
  const fromTray = resolve(tray.ids);
  const owned = properties.filter((p) => p.status === "owned");
  const origin = explicit ? "link" : fromTray.length > 0 ? "list" : "portfolio";
  const selected = origin === "link" ? fromLink : origin === "list" ? fromTray : owned.slice(0, MAX_COMPARE);
  // The compare list lives in the browser, so without ids in the address it is unknown until the page runs there.
  const waiting = !explicit && !mounted;
  const full = selected.length >= MAX_COMPARE;

  const choose = (next: Property[]) => {
    const nextIds = next.map((p) => p.id);
    startTransition(() => {
      showIds(nextIds);
      router.replace(compareHref(nextIds), { scroll: false });
    });
  };
  const toggle = (property: Property) => {
    if (selected.includes(property)) choose(selected.filter((p) => p !== property));
    else if (!full) choose([...selected, property]);
  };

  const groups = [
    { id: "owned", label: "In your portfolio", items: owned },
    { id: "other", label: "Watching or analyzing", items: properties.filter((p) => p.status !== "owned") },
  ].filter((g) => g.items.length > 0);

  const a = DEFAULT_ASSUMPTIONS;

  return (
    <section aria-labelledby="compare-title" className="section">
      <div className="wrap">
        <Reveal className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
          <div className="max-w-[46rem]">
            <p className="eyebrow">
              <Scale strokeWidth={1.8} aria-hidden />
              Compare
            </p>
            <h2 id="compare-title" className="h-section mt-5 text-balance">
              Up to three properties, <b>the same measures.</b>
            </h2>
            <p className="lead mt-5">
              Choose what to put side by side. Every figure is an estimate on the sample dataset, shown as a range from
              the cautious case to the optimistic one.
            </p>
          </div>
          <Link href="/crm/planner" className="link-arrow rounded-full">
            Plan a budget
            <span className="btn btn-orb">
              <ArrowUpRight strokeWidth={1.8} aria-hidden />
            </span>
          </Link>
        </Reveal>

        {waiting ? (
          <div className="mt-12">
            <p role="status" className="sr-only">
              Loading your compare list
            </p>
            <CompareTableSkeleton />
          </div>
        ) : (
          <>
            <div className="mt-12 grid gap-x-12 gap-y-6 lg:grid-cols-2">
              {groups.map((group) => {
                const labelId = `${uid}-${group.id}`;
                return (
                  <div key={group.id} className="min-w-0">
                    <p id={labelId} className="label text-[0.72rem] text-mute">
                      {group.label}
                    </p>
                    <div role="group" aria-labelledby={labelId} className="mt-3.5 flex flex-wrap gap-2">
                      {group.items.map((p) => {
                        const on = selected.includes(p);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            className={chipClass}
                            aria-pressed={on}
                            disabled={!on && full}
                            onClick={() => toggle(p)}
                          >
                            {chipName(p)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="note mt-5" aria-live="polite">
              {selected.length} of {MAX_COMPARE} selected.
              {full ? " Remove one to add another." : ""}
              {origin === "list" ? " Showing your compare list." : ""}
              {origin === "portfolio" ? " Showing the properties you own until you choose others." : ""}
            </p>

            <div className="mt-8">
              {selected.length === 0 ? (
                <p className="rounded-card border border-dashed border-[#d6d0c5] px-6 py-14 text-center text-mute">
                  Nothing selected. Choose up to {MAX_COMPARE} properties above to compare them.
                </p>
              ) : (
                <>
                  {selected.length > 1 ? (
                    <p className="note mb-3 sm:hidden">Swipe sideways to see every property.</p>
                  ) : null}
                  <CompareTable properties={selected} onRemove={toggle} />
                </>
              )}
            </div>
          </>
        )}

        <div className="mt-7 grid gap-x-12 gap-y-4 lg:grid-cols-2">
          <p className="note flex items-start gap-3">
            <span aria-hidden className="mt-[0.5em] h-1.5 w-1.5 flex-none rounded-full bg-bronze" />
            <span>
              Marks the strongest figure in a row, judged at the midpoint of its range. It compares estimates; it is not
              advice to buy or lease.
            </span>
          </p>
          <div>
            <SourceNote source={source} disclaimer />
            <p className="note mt-2">
              Cash flow, cap rate and cash-on-cash use the standard assumptions: {a.downPaymentPct}% down at {a.ratePct}%
              over {a.amortYears} years for a purchase, the existing mortgage for a property you own, a {a.vacancyPct}%
              vacancy allowance and a {a.maintenancePct}% maintenance reserve.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
