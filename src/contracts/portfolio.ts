import { z } from "zod";
import { maximumMoneyCents, portfolioLimit } from "../../public/dashboard/portfolio-store.js";

export const MAX_PROPERTIES = portfolioLimit;
const cents = z.number().int().min(0).max(maximumMoneyCents);
const title = z.string().trim().min(1).max(100);

export const upgradeSchema = z.object({
  id: z.uuid(),
  title,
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
});

export const portfolioSchema = z.array(portfolioPropertySchema).max(MAX_PROPERTIES).refine((properties) =>
  new Set(properties.map(({ id }) => id)).size === properties.length, "Property IDs must be unique.");

export type PortfolioProperty = z.infer<typeof portfolioPropertySchema>;
export type PortfolioUpgrade = z.infer<typeof upgradeSchema>;
