import type { EvidenceSource, PropertySummary } from "../../contracts/turnover.ts";

const sources: EvidenceSource[] = [{
  label: "Fictional hackathon scenario; not a listing or contractor quote",
  kind: "sample",
  url: null,
  observedAt: "2026-11-28T00:00:00.000Z",
}];

function property(
  id: string, name: string, strategy: PropertySummary["strategy"],
  rent: [number, number], operating: [number, number], financing: [number, number],
): PropertySummary {
  return {
    id, name, location: "London, Ontario — fictional example", strategy,
    subletPermission: strategy === "lease-to-sublet" ? "unverified" : "not-applicable",
    estimatedMonthlyRent: { lowCents: rent[0], highCents: rent[1] },
    estimatedMonthlyOperatingCosts: { lowCents: operating[0], highCents: operating[1] },
    estimatedMonthlyFinancingOrLeaseCost: { lowCents: financing[0], highCents: financing[1] },
    estimatedMonthlyCashFlow: {
      lowCents: rent[0] - operating[1] - financing[1],
      highCents: rent[1] - operating[0] - financing[0],
    },
    sources,
    assumptions: [
      "All amounts are invented CAD estimates for demonstrating the application.",
      "Rent represents potential gross monthly revenue before vacancy and expenses.",
      "Operating costs include property taxes where applicable, insurance, utilities, management, a vacancy allowance and maintenance reserve.",
      "Financing or head-lease payments are separate from operating costs. Income tax and appreciation are excluded.",
      ...(strategy === "lease-to-sublet" ? ["Owner permission to sublet has not been verified; improvement recommendations are excluded."] : []),
    ],
  };
}

export function getSampleProperties(): PropertySummary[] {
  return structuredClone([
    property("maple-duplex", "Maple Duplex", "buy-to-rent", [340000, 370000], [90000, 110000], [190000, 190000]),
    property("riverside-condo", "Riverside Condo", "buy-to-rent", [220000, 245000], [65000, 85000], [140000, 140000]),
    property("garden-suite", "Garden Suite", "lease-to-sublet", [190000, 220000], [35000, 50000], [145000, 145000]),
  ]);
}

export function getSamplePortfolio() {
  return { properties: getSampleProperties(), currency: "CAD", dataMode: "sample" } as const;
}

export type UpgradeOption = {
  id: string;
  propertyId: string;
  title: string;
  group: string;
  rationale: string;
  costs: { materialsCents: number; laborCents: number; permitsCents: number; contingencyCents: number; lostRentCents: number };
  annualNetIncrease: { lowCents: number; highCents: number };
  /** Where the figures come from; defaults to the property's own sources. */
  basis?: "sample" | "quote" | "estimate";
  amenity?: string;
  sources?: EvidenceSource[];
  assumptions?: string[];
};

export function getSampleUpgrades(): UpgradeOption[] {
  return [
    { id: "maple-kitchen-refresh", propertyId: "maple-duplex", title: "Refresh kitchen surfaces", group: "maple-kitchen", rationale: "Compare a surface refresh with a full kitchen rebuild.", costs: { materialsCents: 200000, laborCents: 150000, permitsCents: 0, contingencyCents: 40000, lostRentCents: 30000 }, annualNetIncrease: { lowCents: 96000, highCents: 156000 } },
    { id: "maple-kitchen-rebuild", propertyId: "maple-duplex", title: "Rebuild kitchen", group: "maple-kitchen", rationale: "An alternative to the surface refresh, not an additional upgrade.", costs: { materialsCents: 500000, laborCents: 330000, permitsCents: 30000, contingencyCents: 100000, lostRentCents: 20000 }, annualNetIncrease: { lowCents: 168000, highCents: 252000 } },
    { id: "maple-weather-sealing", propertyId: "maple-duplex", title: "Seal windows and doors", group: "maple-sealing", rationale: "Model lower owner-paid utility and maintenance expenses.", costs: { materialsCents: 55000, laborCents: 60000, permitsCents: 0, contingencyCents: 15000, lostRentCents: 15000 }, annualNetIncrease: { lowCents: 36000, highCents: 60000 } },
    { id: "riverside-laundry", propertyId: "riverside-condo", title: "Add laundry equipment", group: "riverside-laundry", rationale: "Model an amenity upgrade after confirming building rules and connections.", costs: { materialsCents: 180000, laborCents: 120000, permitsCents: 15000, contingencyCents: 35000, lostRentCents: 15000 }, annualNetIncrease: { lowCents: 84000, highCents: 120000 } },
    { id: "riverside-lighting", propertyId: "riverside-condo", title: "Update lighting", group: "riverside-lighting", rationale: "Model efficient fixtures and lower owner-paid running costs.", costs: { materialsCents: 50000, laborCents: 65000, permitsCents: 5000, contingencyCents: 15000, lostRentCents: 0 }, annualNetIncrease: { lowCents: 24000, highCents: 48000 } },
    { id: "riverside-paint", propertyId: "riverside-condo", title: "Repaint between tenancies", group: "riverside-paint", rationale: "Model a cosmetic refresh during a planned vacancy.", costs: { materialsCents: 50000, laborCents: 110000, permitsCents: 0, contingencyCents: 20000, lostRentCents: 20000 }, annualNetIncrease: { lowCents: 30000, highCents: 60000 } },
    { id: "garden-furnishings", propertyId: "garden-suite", title: "Refresh furnishings", group: "garden-furnishings", rationale: "Requires verified owner permission before recommending investment.", costs: { materialsCents: 90000, laborCents: 20000, permitsCents: 0, contingencyCents: 15000, lostRentCents: 0 }, annualNetIncrease: { lowCents: 36000, highCents: 60000 } },
  ];
}
