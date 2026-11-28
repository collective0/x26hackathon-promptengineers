import { portfolioSchema, type PortfolioProperty } from "../../contracts/portfolio.ts";
import type { PropertySummary } from "../../contracts/turnover.ts";
import type { UpgradeOption } from "../fixtures/properties.ts";
import { ValidationError } from "./budget-plan.ts";
import { amenityUpgradeEstimates } from "./amenity-upgrades.ts";
import { describeArea } from "../area/quality.ts";
import { torontoListingSource } from "../../../public/dashboard/toronto-listings.js";

const point = (cents: number) => ({ lowCents: cents, highCents: cents });

export function parsePortfolio(input: unknown): PortfolioProperty[] {
  if (input === undefined) return [];
  const result = portfolioSchema.safeParse(input);
  if (!result.success) throw new ValidationError("Check your saved property addresses, rents, costs and upgrades.");
  return result.data;
}

export function portfolioCatalogue(entries: PortfolioProperty[]) {
  const properties: PropertySummary[] = entries.map((entry) => {
    const operating = entry.monthlyMaintenanceCents + entry.monthlyOtherCostCents;
    return {
      id: entry.id,
      name: entry.address,
      location: `${entry.city}, Ontario`,
      strategy: entry.strategy,
      subletPermission: entry.strategy === "buy-to-rent" ? "not-applicable" : entry.subletPermission ? "verified" : "unverified",
      estimatedMonthlyRent: point(entry.monthlyRentCents),
      estimatedMonthlyOperatingCosts: point(operating),
      estimatedMonthlyFinancingOrLeaseCost: point(entry.monthlyPaymentCents),
      estimatedMonthlyCashFlow: point(entry.monthlyRentCents - operating - entry.monthlyPaymentCents),
      sources: [torontoListingSource(entry) ?? { label: "Your saved property figures", kind: "user-provided", url: null, observedAt: entry.observedAt }],
      assumptions: [
        "Monthly costs include the amounts you entered for maintenance, other expenses and financing or head lease.",
        ...(entry.area ? [describeArea(entry.area)] : []),
      ],
    };
  });
  const upgrades: UpgradeOption[] = entries.flatMap((entry) => [...entry.upgrades.map((upgrade) => ({
    id: upgrade.id,
    title: upgrade.title,
    propertyId: entry.id,
    group: upgrade.amenity ? `${entry.id}:${upgrade.amenity}` : upgrade.id,
    basis: "quote" as const,
    ...(upgrade.amenity ? { amenity: upgrade.amenity } : {}),
    rationale: "Uses your itemized upgrade quote and expected monthly net benefit.",
    costs: { materialsCents: upgrade.materialsCents, laborCents: upgrade.laborCents, permitsCents: 0, contingencyCents: upgrade.otherCostCents, lostRentCents: 0 },
    annualNetIncrease: point(upgrade.monthlyBenefitCents * 12),
  })), ...amenityUpgradeEstimates(entry)]);
  const missingAmenityRecords = entries.filter((entry) => !entry.amenities
    && (entry.strategy === "buy-to-rent" || entry.subletPermission)).map((entry) => entry.id);
  return { properties, upgrades, missingAmenityRecords };
}
