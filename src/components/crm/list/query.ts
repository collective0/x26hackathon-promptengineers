import type { Property, Strategy } from "@/contracts/property";
import { DEFAULT_ASSUMPTIONS, cashFlowRange, mid } from "@/lib/finance";
import { STRATEGY_LABEL } from "@/lib/format";

/**
 * URL contract for the CRM list. The page is driven entirely by its query
 * string so every view can be linked to, restored with back/forward, and
 * opened by the voice assistant:
 *
 *   view           all | portfolio | opportunities | saved   (default all)
 *   strategy       buy-to-rent | lease-sublet
 *   neighbourhood  a neighbourhood name, e.g. "The Annex" or "the-annex"
 *   q              free text matched on title, nickname and neighbourhood
 *   sort           cashflow | price | rent                   (default: portfolio first)
 */

export const CRM_PATH = "/crm";

export type CrmView = "all" | "portfolio" | "opportunities" | "saved";
export type CrmSort = "cashflow" | "price" | "rent";

export type CrmFilters = {
  view: CrmView;
  strategy: Strategy | "";
  /** Canonical neighbourhood name from the dataset, or "" for all. */
  neighbourhood: string;
  q: string;
  sort: CrmSort | "";
};

export const DEFAULT_FILTERS: CrmFilters = { view: "all", strategy: "", neighbourhood: "", q: "", sort: "" };

export const VIEW_OPTIONS: ReadonlyArray<{ value: CrmView; label: string }> = [
  { value: "all", label: "All" },
  { value: "portfolio", label: "My portfolio" },
  { value: "opportunities", label: "Opportunities" },
  { value: "saved", label: "Saved" },
];

export const STRATEGY_OPTIONS: ReadonlyArray<{ value: Strategy; label: string }> = [
  { value: "buy-to-rent", label: STRATEGY_LABEL["buy-to-rent"] },
  { value: "lease-sublet", label: STRATEGY_LABEL["lease-sublet"] },
];

export const SORT_OPTIONS: ReadonlyArray<{ value: CrmSort | ""; label: string }> = [
  { value: "", label: "Portfolio first" },
  { value: "cashflow", label: "Est. cash flow, highest first" },
  { value: "price", label: "Price, lowest first" },
  { value: "rent", label: "Est. rent, highest first" },
];

export const MAX_QUERY_LENGTH = 80;

const FILTER_KEYS = ["view", "strategy", "neighbourhood", "q", "sort"] as const;

const isView = (v: string | null): v is CrmView => VIEW_OPTIONS.some((o) => o.value === v);
const isStrategy = (v: string | null): v is Strategy => v === "buy-to-rent" || v === "lease-sublet";
const isSort = (v: string | null): v is CrmSort => v === "cashflow" || v === "price" || v === "rent";

export const toStrategy = (v: string): Strategy | "" => (isStrategy(v) ? v : "");
export const toSort = (v: string): CrmSort | "" => (isSort(v) ? v : "");

const slugify = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Accepts "The Annex", "the-annex" or a spoken fragment such as "annex". */
function matchNeighbourhood(raw: string | null, neighbourhoods: readonly string[]): string {
  const wanted = slugify(raw ?? "");
  if (!wanted) return "";
  return (
    neighbourhoods.find((n) => slugify(n) === wanted) ?? neighbourhoods.find((n) => slugify(n).includes(wanted)) ?? ""
  );
}

type ParamReader = { get(name: string): string | null };

/** Reads the filters from a query string, ignoring anything it does not recognise. */
export function parseFilters(params: ParamReader, neighbourhoods: readonly string[]): CrmFilters {
  const view = params.get("view");
  const strategy = params.get("strategy");
  const sort = params.get("sort");
  return {
    view: isView(view) ? view : "all",
    strategy: isStrategy(strategy) ? strategy : "",
    neighbourhood: matchNeighbourhood(params.get("neighbourhood"), neighbourhoods),
    q: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
    sort: isSort(sort) ? sort : "",
  };
}

/** The URL for a set of filters. Defaults are left out; unrelated parameters are kept. */
export function filtersToHref(filters: CrmFilters, current?: { toString(): string }): string {
  const params = new URLSearchParams(current?.toString() ?? "");
  for (const key of FILTER_KEYS) params.delete(key);
  if (filters.view !== "all") params.set("view", filters.view);
  if (filters.strategy) params.set("strategy", filters.strategy);
  if (filters.neighbourhood) params.set("neighbourhood", filters.neighbourhood);
  if (filters.q.trim()) params.set("q", filters.q);
  if (filters.sort) params.set("sort", filters.sort);
  const query = params.toString();
  return query ? `${CRM_PATH}?${query}` : CRM_PATH;
}

export const sameFilters = (a: CrmFilters, b: CrmFilters) => FILTER_KEYS.every((key) => a[key] === b[key]);

/** True when anything narrows the list (the sort order alone does not). */
export const isNarrowed = (f: CrmFilters) =>
  f.view !== "all" || f.strategy !== "" || f.neighbourhood !== "" || f.q.trim() !== "";

const fold = (s: string) => s.trim().toLowerCase();

/** Midpoint of each property's estimated monthly cash-flow range, used only to order the list. */
export function cashFlowMidpoints(properties: readonly Property[]): Map<string, number> {
  return new Map(properties.map((p) => [p.id, mid(cashFlowRange(p, DEFAULT_ASSUMPTIONS))]));
}

export function selectProperties(
  properties: readonly Property[],
  filters: CrmFilters,
  savedIds: readonly string[],
  flowMid: ReadonlyMap<string, number>,
): Property[] {
  const needle = fold(filters.q);
  const list = properties.filter((p) => {
    if (filters.view === "portfolio" && p.status !== "owned") return false;
    if (filters.view === "opportunities" && p.status === "owned") return false;
    if (filters.view === "saved" && !savedIds.includes(p.id)) return false;
    if (filters.strategy && p.strategy !== filters.strategy) return false;
    if (filters.neighbourhood && p.neighbourhood !== filters.neighbourhood) return false;
    if (needle && ![p.title, p.nickname, p.neighbourhood].some((text) => fold(text).includes(needle))) return false;
    return true;
  });

  // Array.prototype.sort is stable, so ties keep the dataset's order.
  switch (filters.sort) {
    case "cashflow":
      return list.sort((a, b) => (flowMid.get(b.id) ?? 0) - (flowMid.get(a.id) ?? 0));
    case "price":
      // Lease-and-sublet opportunities have no purchase price, so they go last.
      return list.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
    case "rent":
      return list.sort((a, b) => mid(b.rent.range) - mid(a.rent.range));
    default:
      return list.sort((a, b) => Number(b.status === "owned") - Number(a.status === "owned"));
  }
}
