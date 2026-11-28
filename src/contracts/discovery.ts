import { z } from "zod";

export const markets = {
  Toronto: { geography: 27, slug: "toronto" },
  London: { geography: 21, slug: "london" },
  Hamilton: { geography: 18, slug: "hamilton" },
  Kitchener: { geography: 20, slug: "kitchener" },
  Waterloo: { geography: 20, slug: "waterloo" },
  Cambridge: { geography: 20, slug: "cambridge" },
  Ottawa: { geography: 23, slug: "ottawa" },
  Windsor: { geography: 28, slug: "windsor" },
  Kingston: { geography: 19, slug: "kingston" },
  Barrie: { geography: 13, slug: "barrie" },
  Oshawa: { geography: 22, slug: "oshawa" },
  "St. Catharines": { geography: 25, slug: "st-catharines" },
} as const;

export const marketNames = Object.keys(markets) as [keyof typeof markets, ...(keyof typeof markets)[]];
export const discoveryQuery = z.object({
  city: z.enum(marketNames),
  bedrooms: z.number().int().min(0).max(3).default(2),
  housing: z.enum(["apartment", "house"]).default("apartment"),
  strategy: z.enum(["both", "buy-to-rent", "lease-to-sublet"]).default("both"),
  maintenancePct: z.number().finite().min(0).max(100).default(5),
}).refine((query) => query.housing !== "house" || query.bedrooms >= 2, "Choose two or three-plus bedrooms for a house benchmark.");

export type DiscoveryQuery = z.infer<typeof discoveryQuery>;
export type RentalListing = {
  id: string;
  address: string;
  kind: "sale" | "lease";
  askingCents: number;
  monthlyRentCents: number | null;
  monthlyMaintenanceCents: number | null;
  leaseSpreadCents: number | null;
  url: string;
};
/** A saved CRM property or lead compared with the public rent benchmark for its size. */
export type SavedLeadEvaluation = {
  propertyId: string;
  address: string;
  bedrooms: number;
  strategy: "buy-to-rent" | "lease-to-sublet";
  subletPermission: "not-applicable" | "verified" | "unverified";
  /** Average asking rent for this unit size in the city: what you could expect to charge. */
  marketRentCents: number | null;
  benchmarkQuarter: string | null;
  /** Monthly head lease or mortgage you recorded. */
  monthlyPaymentCents: number;
  /** Recorded maintenance, or the reserve percentage of market rent when none was recorded. */
  monthlyMaintenanceCents: number | null;
  maintenanceBasis: "recorded" | "reserve";
  monthlyOtherCostCents: number;
  /** Market rent less payment, maintenance and other costs. */
  monthlySpreadCents: number | null;
  areaQualityIndex: number | null;
};
export type DiscoveryResult = {
  query: DiscoveryQuery;
  fetchedAt: string;
  benchmark: { monthlyCents: number; quarter: string; release: string; caution: boolean; source: string } | null;
  monthlyMaintenanceCents: number | null;
  listingStatus: "live" | "source-links" | "unavailable";
  links: { sale: string; lease: string };
  listings: RentalListing[];
  savedLeads?: SavedLeadEvaluation[];
};
