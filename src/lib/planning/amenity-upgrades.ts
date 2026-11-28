import type { Amenity, PortfolioProperty } from "../../contracts/portfolio.ts";
import type { EvidenceSource } from "../../contracts/turnover.ts";
import type { UpgradeOption } from "../fixtures/properties.ts";

type Range = [number, number];
type Catalogue = {
  title: string;
  /** CAD dollars: fixed amount plus an amount per bedroom (studios count as one). */
  materials: Range; materialsPerBedroom?: Range;
  labor: Range; laborPerBedroom?: Range;
  permits?: number;
  /** Days the unit cannot be rented while the work is done. */
  downtimeDays: number;
  /** Monthly rent premium as a percentage of the current rent. */
  premiumPercent: Range;
  /** Annual replacement reserve as a percentage of the one-time cost. */
  annualReservePercent?: number;
  cosmetic?: boolean;
  /** Removable work a leaseholder can do with permission to sublet. */
  portable?: boolean;
  requires?: Amenity;
};

export const amenityLabels: Record<Amenity, string> = {
  "in-suite-laundry": "In-suite laundry", dishwasher: "Dishwasher", "air-conditioning": "Air conditioning",
  "updated-kitchen": "Updated kitchen", "updated-bathroom": "Updated bathroom", "modern-flooring": "Modern flooring",
  "fresh-paint": "Fresh paint", "led-lighting": "LED lighting", "smart-lock": "Keyless entry", furnished: "Furnished",
  parking: "Parking", "ev-charger": "EV charger",
};

/**
 * Typical Ontario installed-cost ranges in CAD and rent premiums as a share of
 * current rent. The plan uses the high cost and the low premium, so the ranked
 * return is conservative. Saved quotes replace these figures.
 */
const catalogue: Partial<Record<Amenity, Catalogue>> = {
  "in-suite-laundry": { title: "Add in-suite laundry", materials: [1800, 2600], labor: [1200, 2200], permits: 300, downtimeDays: 3, premiumPercent: [4, 6] },
  dishwasher: { title: "Install a dishwasher", materials: [700, 1000], labor: [300, 550], downtimeDays: 0, premiumPercent: [1.5, 2.5] },
  "air-conditioning": { title: "Add ductless air conditioning", materials: [2200, 3200], labor: [1500, 2500], downtimeDays: 1, premiumPercent: [2.5, 4] },
  "updated-kitchen": { title: "Refresh the kitchen", materials: [3000, 5000], labor: [2500, 4000], downtimeDays: 7, premiumPercent: [4, 7], cosmetic: true },
  "updated-bathroom": { title: "Refresh the bathroom", materials: [1500, 2800], labor: [1500, 2800], downtimeDays: 4, premiumPercent: [2, 3.5], cosmetic: true },
  "modern-flooring": { title: "Install vinyl plank flooring", materials: [900, 1300], materialsPerBedroom: [700, 1000], labor: [800, 1200], laborPerBedroom: [600, 900], downtimeDays: 4, premiumPercent: [2, 4], cosmetic: true },
  "fresh-paint": { title: "Repaint the unit", materials: [300, 500], materialsPerBedroom: [150, 250], labor: [800, 1300], laborPerBedroom: [400, 600], downtimeDays: 2, premiumPercent: [1, 2], cosmetic: true },
  "led-lighting": { title: "Upgrade to LED fixtures", materials: [250, 500], labor: [250, 500], downtimeDays: 0, premiumPercent: [0.5, 1] },
  "smart-lock": { title: "Install keyless entry", materials: [250, 400], labor: [100, 200], downtimeDays: 0, premiumPercent: [0.3, 0.8] },
  furnished: { title: "Furnish the unit", materials: [2500, 4000], materialsPerBedroom: [1500, 2200], labor: [200, 500], downtimeDays: 0, premiumPercent: [8, 15], annualReservePercent: 10, portable: true },
  "ev-charger": { title: "Install a Level 2 EV charger", materials: [700, 1100], labor: [900, 1600], permits: 300, downtimeDays: 0, premiumPercent: [1, 2], requires: "parking" },
};

const missingText: Record<Amenity, string> = {
  "in-suite-laundry": "The unit has no in-suite laundry.", dishwasher: "The unit has no dishwasher.",
  "air-conditioning": "The unit has no air conditioning.", "updated-kitchen": "The kitchen hasn't been updated.",
  "updated-bathroom": "The bathroom hasn't been updated.", "modern-flooring": "The flooring is older.",
  "fresh-paint": "The unit hasn't been repainted recently.", "led-lighting": "The light fixtures aren't LED.",
  "smart-lock": "The unit has no keyless entry.", furnished: "The unit is unfurnished.",
  parking: "The unit has no parking.", "ev-charger": "The parking has no EV charger.",
};
const conditionFactor = { dated: 1.2, average: 1, updated: 0.6 } as const;
const dollars = (value: number) => Math.round(value * 100);

/** Areas with more nearby amenities support larger premiums: 0.8x at 0 up to 1.2x at 100. */
export function areaFactor(property: PortfolioProperty) {
  return property.area ? 0.8 + 0.4 * property.area.index / 100 : 1;
}

export const estimateSource = (observedAt: string): EvidenceSource => ({
  label: "Turnover installed-cost and rent-premium estimate for Ontario; confirm with a contractor quote",
  kind: "estimate", url: null, observedAt,
});

export function amenityUpgradeEstimates(property: PortfolioProperty): UpgradeOption[] {
  if (!property.amenities) return [];
  const present = new Set(property.amenities);
  const quoted = new Set(property.upgrades.map((upgrade) => upgrade.amenity).filter(Boolean));
  const rooms = Math.max(property.bedrooms, 1);
  const leaseholder = property.strategy === "lease-to-sublet";
  const area = areaFactor(property);
  const options: UpgradeOption[] = [];
  for (const [key, item] of Object.entries(catalogue) as [Amenity, Catalogue][]) {
    if (present.has(key) || quoted.has(key) || (item.requires && !present.has(item.requires)) || (leaseholder && !item.portable)) continue;
    const factor = area * (item.cosmetic ? conditionFactor[property.condition ?? "average"] : 1);
    const materialsCents = dollars(item.materials[1] + (item.materialsPerBedroom?.[1] ?? 0) * rooms);
    const laborCents = dollars(item.labor[1] + (item.laborPerBedroom?.[1] ?? 0) * rooms);
    const permitsCents = dollars(item.permits ?? 0);
    const contingencyCents = Math.round((materialsCents + laborCents) * 0.1);
    const lostRentCents = Math.round(property.monthlyRentCents * item.downtimeDays / 30);
    const oneTime = materialsCents + laborCents + permitsCents + contingencyCents;
    const reserve = Math.round(oneTime * (item.annualReservePercent ?? 0) / 100);
    const annual = (percent: number) => Math.max(0, Math.round(property.monthlyRentCents * 12 * percent / 100 * factor) - reserve);
    const areaNote = property.area ? `area quality ${property.area.index}/100 (${area.toFixed(2)}x)` : "no area score recorded (1.00x)";
    options.push({
      id: `estimate:${property.id}:${key}`,
      propertyId: property.id,
      title: item.title,
      group: `${property.id}:${key}`,
      amenity: key,
      basis: "estimate",
      rationale: `${missingText[key]} Estimated rent premium ${item.premiumPercent[0]}–${item.premiumPercent[1]}% of current rent, adjusted for ${areaNote}${item.cosmetic ? ` and ${property.condition ?? "average"} condition` : ""}.`,
      costs: { materialsCents, laborCents, permitsCents, contingencyCents, lostRentCents },
      annualNetIncrease: { lowCents: annual(item.premiumPercent[0]), highCents: annual(item.premiumPercent[1]) },
      sources: [estimateSource(property.observedAt)],
      assumptions: [
        "Cost uses the high end of a typical Ontario installed-cost range plus 10% contingency; return uses the low end of the rent premium.",
        ...(item.downtimeDays ? [`Includes ${item.downtimeDays} days of lost rent, assuming the work happens between tenancies.`] : []),
        ...(reserve ? [`Subtracts a ${item.annualReservePercent}% annual replacement reserve.`] : []),
        "Rent increases for sitting tenants follow Ontario guideline rules; the premium applies to a new tenancy.",
        "Confirm building rules, permits and a contractor quote before committing.",
      ],
    });
  }
  return options;
}
