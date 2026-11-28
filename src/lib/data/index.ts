import type { DemandAnchor, Property, Strategy, PipelineStatus } from "@/contracts/property";
import { DEMAND_ANCHORS, PROPERTIES } from "./properties";

export { DATA_AS_OF, DEMAND_ANCHORS, PROPERTIES, SAMPLE_SOURCE } from "./properties";

/**
 * Data access layer.
 *
 * Components never import the dataset directly for page data: they call these
 * async functions, so swapping the sample data for the real API later is a
 * change to this file only. The small delay stands in for network latency so
 * loading states are exercised; set NEXT_PUBLIC_DEMO_LATENCY_MS=0 to remove it.
 */
const LATENCY_MS = Number(process.env.NEXT_PUBLIC_DEMO_LATENCY_MS ?? 450);

const wait = (ms: number) => (ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

export type PropertyFilter = {
  strategy?: Strategy;
  status?: PipelineStatus;
  neighbourhood?: string;
  minBeds?: number;
};

export async function getProperties(filter: PropertyFilter = {}): Promise<Property[]> {
  await wait(LATENCY_MS);
  return PROPERTIES.filter(
    (p) =>
      (!filter.strategy || p.strategy === filter.strategy) &&
      (!filter.status || p.status === filter.status) &&
      (!filter.neighbourhood || p.neighbourhood === filter.neighbourhood) &&
      (!filter.minBeds || p.beds >= filter.minBeds),
  );
}

export async function getProperty(slug: string): Promise<Property | undefined> {
  await wait(LATENCY_MS);
  return PROPERTIES.find((p) => p.slug === slug);
}

export async function getPropertiesByIds(ids: string[]): Promise<Property[]> {
  await wait(LATENCY_MS);
  return ids.map((id) => PROPERTIES.find((p) => p.id === id || p.slug === id)).filter((p): p is Property => Boolean(p));
}

export async function getDemandAnchors(): Promise<DemandAnchor[]> {
  await wait(LATENCY_MS / 2);
  return DEMAND_ANCHORS;
}

export const NEIGHBOURHOODS = Array.from(new Set(PROPERTIES.map((p) => p.neighbourhood))).sort();

/** Synchronous lookups for client-side features such as the assistant. */
export const findProperty = (idOrSlug: string) => PROPERTIES.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
export const ownedProperties = () => PROPERTIES.filter((p) => p.status === "owned");
