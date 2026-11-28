"use client";

import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, RotateCcw } from "lucide-react";
import type { Property } from "@/contracts/property";
import { Reveal, Words } from "@/components/ui/reveal";
import { useCompare, useSaved } from "@/lib/store";
import { useMounted } from "@/lib/use-mounted";
import { CompareTray } from "./compare-tray";
import { FilterBar } from "./filter-bar";
import { ResultsGrid } from "./results-grid";
import {
  CRM_PATH,
  DEFAULT_FILTERS,
  cashFlowMidpoints,
  filtersToHref,
  isNarrowed,
  parseFilters,
  sameFilters,
  selectProperties,
  type CrmFilters,
  type CrmView,
} from "./query";

/** How long the search box waits after the last keystroke before the URL is updated. */
const SEARCH_DEBOUNCE_MS = 250;

type Props = {
  /** Every property in the dataset; views and filters are applied here in the browser. */
  properties: Property[];
  neighbourhoods: string[];
  /**
   * The "sample data" line shown under the results. It is rendered on the server
   * and passed in, because its date is formatted with Intl and must not be
   * formatted a second time by a browser that may word it differently.
   */
  sourceNote: ReactNode;
};

/**
 * The interactive part of the CRM list: filter bar, results and compare tray.
 *
 * The query string is the single source of truth, so any view can be linked
 * to, restored with back/forward, or opened by the voice assistant. Changes
 * are shown optimistically and then written with `router.replace`, which
 * keeps the controls instant however long the navigation takes.
 */
export function CrmBrowser({ properties, neighbourhoods, sourceNote }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mounted = useMounted();
  const saved = useSaved();
  const compare = useCompare();

  // After a navigation away, Next keeps this page mounted but hidden so that
  // coming back is instant, and the URL hooks then describe the page that
  // replaced it. The query string is therefore only followed while this page is
  // the one on screen; otherwise the list would quietly re-filter itself to
  // another page's URL behind the scenes.
  const liveQuery = searchParams.toString();
  const [query, setQuery] = useState(liveQuery);
  if (pathname === CRM_PATH && query !== liveQuery) setQuery(liveQuery);

  // `settled` is what the URL says now; `pending` runs ahead of it while a navigation is in flight.
  const settled = useMemo(() => parseFilters(new URLSearchParams(query), neighbourhoods), [query, neighbourhoods]);
  const [pending, setPending] = useOptimistic(settled);
  const [, startTransition] = useTransition();

  // Search text is held here while the visitor types and reaches the URL once they pause.
  const [typing, setTyping] = useState<string | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelTypingTimer = () => {
    if (typingTimer.current !== null) {
      clearTimeout(typingTimer.current);
      typingTimer.current = null;
    }
  };

  useEffect(
    () => () => {
      if (typingTimer.current !== null) clearTimeout(typingTimer.current);
    },
    [],
  );

  const filters = useMemo<CrmFilters>(
    () => (typing === null ? pending : { ...pending, q: typing }),
    [pending, typing],
  );

  /** Shows `next` straight away and brings the URL in line with it. */
  const commit = (next: CrmFilters) => {
    cancelTypingTimer();
    setTyping(null);
    if (sameFilters(next, pending)) return;
    startTransition(() => {
      setPending(next);
      router.replace(filtersToHref(next, query), { scroll: false });
    });
  };

  const handleChange = (patch: Partial<CrmFilters>) => commit({ ...filters, ...patch });

  const handleSearch = (text: string) => {
    setTyping(text);
    cancelTypingTimer();
    typingTimer.current = setTimeout(() => {
      typingTimer.current = null;
      commit({ ...pending, q: text });
    }, SEARCH_DEBOUNCE_MS);
  };

  // Both reset buttons disappear once the filters are cleared, so focus moves to the result count instead of being lost.
  const resultLine = useRef<HTMLParagraphElement>(null);
  const handleReset = () => {
    commit(DEFAULT_FILTERS);
    resultLine.current?.focus({ preventScroll: true });
  };

  const flowMid = useMemo(() => cashFlowMidpoints(properties), [properties]);
  const results = useMemo(
    () => selectProperties(properties, filters, saved.ids, flowMid),
    [properties, filters, saved.ids, flowMid],
  );

  const counts = useMemo<Record<CrmView, number>>(() => {
    const owned = properties.filter((p) => p.status === "owned").length;
    return {
      all: properties.length,
      portfolio: owned,
      opportunities: properties.length - owned,
      saved: properties.filter((p) => saved.ids.includes(p.id)).length,
    };
  }, [properties, saved.ids]);

  // Ids left in the browser store for properties that no longer exist are ignored.
  const compareItems = useMemo(
    () =>
      compare.ids.flatMap((id) => {
        const match = properties.find((p) => p.id === id);
        return match ? [{ id: match.id, nickname: match.nickname }] : [];
      }),
    [compare.ids, properties],
  );
  const compareIds = useMemo(() => compareItems.map((item) => item.id), [compareItems]);

  // Saved properties live in the browser, so the server cannot know them: wait for the store before judging.
  const savedLoading = filters.view === "saved" && !mounted;
  const showSubletNote = filters.strategy === "lease-sublet" || results.some((p) => p.strategy === "lease-sublet");
  const canReset = !sameFilters(filters, DEFAULT_FILTERS);

  return (
    <>
      <section id="properties" aria-label="Properties" className="section pt-[clamp(56px,6.5vw,96px)]">
        <div className="wrap">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
            <div>
              <p className="eyebrow">
                <LayoutGrid strokeWidth={1.8} aria-hidden />
                Properties
              </p>
              <Words
                as="h2"
                className="h-section mt-4 text-ink"
                lines={[{ text: "Every property," }, { text: "side by side.", bold: true }]}
              />
            </div>
            <Reveal delay={0.15} className="lg:max-w-[30rem]">
              <p className="lead">
                Narrow the list by pipeline stage, strategy or neighbourhood. Rent and cash flow are estimates on
                sample data, always shown as a range.
              </p>
            </Reveal>
          </div>

          <FilterBar
            className="mt-10"
            filters={filters}
            counts={counts}
            neighbourhoods={neighbourhoods}
            showSubletNote={showSubletNote}
            onChange={handleChange}
            onSearch={handleSearch}
            onSearchSubmit={() => commit(filters)}
          />

          <div className="mt-8 flex min-h-[59px] flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-5">
            <p ref={resultLine} tabIndex={-1} className="text-[0.95rem] text-soft">
              <span role="status" aria-live="polite" aria-atomic="true" className="font-display font-medium text-ink">
                {savedLoading
                  ? "Loading your saved properties"
                  : `${results.length} ${results.length === 1 ? "property" : "properties"}`}
              </span>
              {savedLoading ? null : isNarrowed(filters) ? ` · filtered from ${properties.length}` : " · sample data"}
            </p>
            {canReset && (results.length > 0 || savedLoading) ? (
              <button type="button" onClick={handleReset} className="btn btn-outline btn-sm">
                <RotateCcw strokeWidth={1.8} aria-hidden />
                Reset filters
              </button>
            ) : null}
          </div>

          <div className="mt-10">
            <ResultsGrid
              properties={results}
              listKey={`${filters.view}|${filters.strategy}|${filters.neighbourhood}|${filters.sort}`}
              total={properties.length}
              loading={savedLoading}
              emptyReason={filters.view === "saved" && counts.saved === 0 ? "saved" : "filters"}
              compareIds={compareIds}
              onToggleCompare={compare.toggle}
              onReset={handleReset}
            />
          </div>

          {results.length > 0 && !savedLoading ? sourceNote : null}
        </div>
      </section>

      <CompareTray items={compareItems} onClear={compare.clear} />
    </>
  );
}
