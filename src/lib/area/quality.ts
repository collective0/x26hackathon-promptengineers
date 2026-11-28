import type { AreaQuality } from "../../contracts/portfolio.ts";

/**
 * Area quality index from OpenStreetMap, looked up through the public Nominatim
 * service. It counts everyday amenities within roughly 800 m of the property and
 * scores each category against a target for a dense, walkable Ontario
 * neighbourhood (calibrated so downtown Toronto reaches 100 and inner suburbs
 * land around 40-65). It describes the
 * area's amenities, never the people who live there.
 */
export const AREA_RADIUS_METERS = 800;
const nominatim = "https://nominatim.openstreetmap.org/search";
const userAgent = "Turnover-rental-CRM/0.2 (area amenity index)";

type Category = keyof NonNullable<AreaQuality["counts"]>;
const categories: { key: Category; query: string; types: string[]; target: number; weight: number; label: string }[] = [
  { key: "rapidTransit", query: "subway station", types: ["subway", "station", "subway_entrance", "tram_stop", "light_rail"], target: 2, weight: 20, label: "subway or rail stations" },
  { key: "busStops", query: "bus stop", types: ["bus_stop", "platform"], target: 25, weight: 10, label: "bus stops" },
  { key: "groceries", query: "supermarket", types: ["supermarket", "greengrocer", "convenience"], target: 6, weight: 15, label: "grocery stores" },
  { key: "schools", query: "school", types: ["school", "kindergarten", "college", "university"], target: 5, weight: 10, label: "schools" },
  { key: "parks", query: "park", types: ["park", "playground", "garden", "nature_reserve"], target: 8, weight: 15, label: "parks" },
  { key: "pharmacies", query: "pharmacy", types: ["pharmacy", "clinic", "doctors", "hospital"], target: 6, weight: 10, label: "pharmacies or clinics" },
  { key: "cafes", query: "cafe", types: ["cafe", "restaurant", "fast_food", "bakery"], target: 30, weight: 20, label: "cafés and restaurants" },
];

export class AreaLookupError extends Error {}

export function areaIndex(counts: NonNullable<AreaQuality["counts"]>) {
  return Math.round(categories.reduce((sum, { key, target, weight }) => sum + weight * Math.min(counts[key] / target, 1), 0));
}

export function describeArea(area: AreaQuality) {
  if (!area.counts) return `Area quality ${area.index}/100 (entered by you).`;
  const counts = area.counts;
  return `Area quality ${area.index}/100 from OpenStreetMap within about ${area.radiusMeters ?? AREA_RADIUS_METERS} m: `
    + categories.map(({ key, label }) => `${counts[key]} ${label}`).join(", ") + ".";
}

type Fetcher = typeof fetch;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function search(params: Record<string, string>, fetcher: Fetcher) {
  const url = new URL(nominatim);
  url.search = new URLSearchParams({ format: "jsonv2", countrycodes: "ca", ...params }).toString();
  let response: Response;
  try {
    response = await fetcher(url, { headers: { "User-Agent": userAgent, Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
  } catch { throw new AreaLookupError("OpenStreetMap is unavailable right now. Try again, or enter an area score yourself."); }
  if (!response.ok) throw new AreaLookupError("OpenStreetMap did not answer the area lookup. Try again in a minute.");
  const body = await response.json() as { lat?: string; lon?: string; type?: string }[];
  if (!Array.isArray(body)) throw new AreaLookupError("OpenStreetMap returned an unexpected response.");
  return body;
}

export async function geocodeOntario(address: string, city: string, fetcher: Fetcher = fetch) {
  const [match] = await search({ q: `${address}, ${city}, Ontario`, limit: "1" }, fetcher);
  const lat = Number(match?.lat), lng = Number(match?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new AreaLookupError("That address wasn’t found in OpenStreetMap. Check the street and city.");
  return { lat, lng };
}

/** Nominatim's usage policy allows one request per second, so lookups run in sequence. */
export async function lookupAreaQuality(coordinates: { lat: number; lng: number }, fetcher: Fetcher = fetch, delayMs = 1100): Promise<AreaQuality> {
  const dLat = AREA_RADIUS_METERS / 111_320;
  const dLng = dLat / Math.max(Math.cos(coordinates.lat * Math.PI / 180), 0.2);
  const viewbox = [coordinates.lng - dLng, coordinates.lat + dLat, coordinates.lng + dLng, coordinates.lat - dLat].map((value) => value.toFixed(6)).join(",");
  const counts = {} as NonNullable<AreaQuality["counts"]>;
  for (const [position, category] of categories.entries()) {
    if (position) await pause(delayMs);
    const results = await search({ q: category.query, viewbox, bounded: "1", limit: "50" }, fetcher);
    counts[category.key] = results.filter((item) => !item.type || category.types.includes(item.type)).length;
  }
  return { index: areaIndex(counts), source: "openstreetmap", observedAt: new Date().toISOString(), radiusMeters: AREA_RADIUS_METERS, counts };
}
