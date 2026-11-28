import { z } from "zod";
import { maximumMoneyCents, portfolioLimit } from "../../public/dashboard/portfolio-store.js";

export const MAX_PROPERTIES = portfolioLimit;
const cents = z.number().int().min(0).max(maximumMoneyCents);
const title = z.string().trim().min(1).max(100);

/** Amenities a rental unit can already have. Missing ones become upgrade candidates. */
export const amenityKeys = [
  "in-suite-laundry", "dishwasher", "air-conditioning", "updated-kitchen", "updated-bathroom",
  "modern-flooring", "fresh-paint", "led-lighting", "smart-lock", "furnished", "parking", "ev-charger",
] as const;
export const amenitySchema = z.enum(amenityKeys);
export type Amenity = z.infer<typeof amenitySchema>;

const areaCount = z.number().int().min(0).max(1000);
/** Area quality index (0-100) derived from nearby OpenStreetMap amenities, or entered by the user. */
export const areaQualitySchema = z.object({
  index: z.number().int().min(0).max(100),
  source: z.enum(["openstreetmap", "user"]),
  observedAt: z.iso.datetime(),
  radiusMeters: z.number().int().min(100).max(5000).optional(),
  counts: z.object({
    rapidTransit: areaCount, busStops: areaCount, groceries: areaCount, schools: areaCount,
    parks: areaCount, pharmacies: areaCount, cafes: areaCount,
  }).optional(),
});
export type AreaQuality = z.infer<typeof areaQualitySchema>;

export const upgradeSchema = z.object({
  id: z.uuid(),
  title,
  /** The amenity this quote provides. A quote replaces Turnover's estimate for that amenity. */
  amenity: amenitySchema.optional(),
  materialsCents: cents,
  laborCents: cents,
  otherCostCents: cents,
  monthlyBenefitCents: cents,
}).refine((upgrade) => upgrade.materialsCents + upgrade.laborCents + upgrade.otherCostCents > 0, "Enter a positive upgrade cost.");

export const portfolioPropertySchema = z.object({
  id: z.uuid(),
  address: title,
  city: z.string().trim().min(1).max(60),
  bedrooms: z.number().int().min(0).max(8),
  strategy: z.enum(["buy-to-rent", "lease-to-sublet"]),
  subletPermission: z.boolean(),
  monthlyRentCents: cents,
  monthlyMaintenanceCents: cents,
  monthlyOtherCostCents: cents,
  monthlyPaymentCents: cents,
  observedAt: z.iso.datetime(),
  coordinates: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  upgrades: z.array(upgradeSchema).max(10),
  /** Amenities the unit already has. Undefined means not yet recorded, so no estimates are suggested. */
  amenities: z.array(amenitySchema).max(amenityKeys.length).refine((list) => new Set(list).size === list.length, "List each amenity once.").optional(),
  condition: z.enum(["dated", "average", "updated"]).optional(),
  area: areaQualitySchema.optional(),
});

export const portfolioSchema = z.array(portfolioPropertySchema).max(MAX_PROPERTIES).refine((properties) =>
  new Set(properties.map(({ id }) => id)).size === properties.length, "Property IDs must be unique.");

export type PortfolioProperty = z.infer<typeof portfolioPropertySchema>;
export type PortfolioUpgrade = z.infer<typeof upgradeSchema>;
