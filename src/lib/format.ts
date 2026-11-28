import type { Range } from "@/contracts/property";

const cadFmt = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
  currencyDisplay: "narrowSymbol",
});

/** $1,438,000 */
export const cad = (n: number) => cadFmt.format(Math.round(n));

/** +$310 or −$1,101 (true minus sign). */
export const cadSigned = (n: number) => `${n < 0 ? "−" : "+"}${cadFmt.format(Math.abs(Math.round(n)))}`;

/** $1.44M, $648K */
export const cadCompact = (n: number) => {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2).replace(/0$/, "")}M`;
  if (abs >= 10_000) return `$${Math.round(n / 1000)}K`;
  return cad(n);
};

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** $2,450 – $2,700, rounded to a sensible step so ranges do not look falsely precise. */
export const cadRange = (r: Range, step = 10) => `${cad(roundTo(r.low, step))} – ${cad(roundTo(r.high, step))}`;

export const cadSignedRange = (r: Range, step = 10) =>
  `${cadSigned(roundTo(r.low, step))} to ${cadSigned(roundTo(r.high, step))}`;

export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export const pctRange = (r: Range, digits = 0) => `${r.low.toFixed(digits)} – ${r.high.toFixed(digits)}%`;

export const yearsRange = (r: Range) => {
  const f = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : "–");
  return `${f(r.low)} – ${f(r.high)} yrs`;
};

export const num = (n: number) => new Intl.NumberFormat("en-CA").format(Math.round(n));

/** 20 Nov 2026 */
export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** Great-circle distance in kilometres. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const km = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`;

export const TYPE_LABEL: Record<string, string> = {
  duplex: "Duplex",
  triplex: "Triplex",
  "semi-detached": "Semi-detached",
  detached: "Detached",
  townhouse: "Townhouse",
  condo: "Condo",
  bungalow: "Bungalow",
  "mixed-use": "Mixed-use",
  apartment: "Apartment",
};

export const STRATEGY_LABEL: Record<string, string> = {
  "buy-to-rent": "Buy to rent",
  "lease-sublet": "Lease and sublet",
};

export const STATUS_LABEL: Record<string, string> = {
  owned: "In my portfolio",
  analyzing: "Analyzing",
  watching: "Watching",
};

/** +$660 to +$1.2K — a signed range that always fits on one line. */
export const cadCompactSignedRange = (r: Range, step = 10) => {
  const f = (n: number) => `${n < 0 ? "−" : "+"}${cadCompact(Math.abs(roundTo(n, step)))}`;
  return `${f(r.low)} to ${f(r.high)}`;
};
