"use client";

import { useId } from "react";
import { ChevronDown, Heart, Search, X } from "lucide-react";
import {
  MAX_QUERY_LENGTH,
  SORT_OPTIONS,
  STRATEGY_OPTIONS,
  VIEW_OPTIONS,
  toSort,
  type CrmFilters,
  type CrmView,
} from "./query";

type Props = {
  filters: CrmFilters;
  /** How many properties each view holds, before the other filters apply. */
  counts: Record<CrmView, number>;
  neighbourhoods: readonly string[];
  /** Shown whenever lease-and-sublet opportunities are part of the list. */
  showSubletNote: boolean;
  onChange: (patch: Partial<CrmFilters>) => void;
  /** Fires on every keystroke; the parent decides when the URL catches up. */
  onSearch: (text: string) => void;
  onSearchSubmit: () => void;
  className?: string;
};

const CAPTION = "label block text-[0.6875rem] text-soft";

/** View, strategy, neighbourhood, search and sort controls for the CRM list. */
export function FilterBar({
  filters,
  counts,
  neighbourhoods,
  showSubletNote,
  onChange,
  onSearch,
  onSearchSubmit,
  className,
}: Props) {
  const id = useId();
  const viewLabel = `${id}-view`;
  const strategyLabel = `${id}-strategy`;
  const searchId = `${id}-q`;
  const neighbourhoodId = `${id}-neighbourhood`;
  const sortId = `${id}-sort`;

  return (
    <div className={`card rounded-panel p-5 sm:p-7 lg:p-8 ${className ?? ""}`}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
        <div role="group" aria-labelledby={viewLabel} className="min-w-0">
          <p id={viewLabel} className={CAPTION}>
            View
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {VIEW_OPTIONS.map((option) => {
              const active = filters.view === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className="chip"
                  aria-pressed={active}
                  onClick={() => onChange({ view: option.value })}
                >
                  {option.value === "saved" ? <Heart className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden /> : null}
                  {option.label}
                  <span className={`figure text-[0.75rem] ${active ? "text-white/65" : "text-soft"}`}>
                    {counts[option.value]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div role="group" aria-labelledby={strategyLabel} className="min-w-0">
          <p id={strategyLabel} className={CAPTION}>
            Strategy
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {STRATEGY_OPTIONS.map((option) => {
              const active = filters.strategy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className="chip"
                  aria-pressed={active}
                  onClick={() => onChange({ strategy: active ? "" : option.value })}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-x-4 gap-y-5 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <form
          role="search"
          aria-label="Search properties"
          className="sm:col-span-2 lg:col-span-1"
          onSubmit={(event) => {
            event.preventDefault();
            onSearchSubmit();
          }}
        >
          <label htmlFor={searchId} className={CAPTION}>
            Search
          </label>
          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-soft"
              strokeWidth={1.8}
              aria-hidden
            />
            <input
              id={searchId}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_QUERY_LENGTH}
              placeholder="Name or neighbourhood"
              value={filters.q}
              onChange={(event) => onSearch(event.target.value)}
              className="field pl-11 pr-11 placeholder:text-soft max-md:text-base [&::-webkit-search-cancel-button]:appearance-none"
            />
            {filters.q ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onChange({ q: "" })}
                className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-soft transition-colors duration-500 hover:bg-mist hover:text-ink"
              >
                <X className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </button>
            ) : null}
          </div>
        </form>

        <div>
          <label htmlFor={neighbourhoodId} className={CAPTION}>
            Neighbourhood
          </label>
          <div className="relative mt-3">
            <select
              id={neighbourhoodId}
              className="field appearance-none pr-11 max-md:text-base"
              value={filters.neighbourhood}
              onChange={(event) => onChange({ neighbourhood: event.target.value })}
            >
              <option value="">All neighbourhoods</option>
              {neighbourhoods.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-soft"
              strokeWidth={1.8}
              aria-hidden
            />
          </div>
        </div>

        <div>
          <label htmlFor={sortId} className={CAPTION}>
            Sort by
          </label>
          <div className="relative mt-3">
            <select
              id={sortId}
              className="field appearance-none pr-11 max-md:text-base"
              value={filters.sort}
              onChange={(event) => onChange({ sort: toSort(event.target.value) })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value || "default"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-soft"
              strokeWidth={1.8}
              aria-hidden
            />
          </div>
        </div>
      </div>

      {showSubletNote ? (
        <p className="note mt-6 border-t border-line pt-5 text-mute">
          Lease-and-sublet opportunities are only viable with the owner&apos;s written consent. Each one shows whether
          that consent has been verified.
        </p>
      ) : null}
    </div>
  );
}
