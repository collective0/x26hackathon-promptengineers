/**
 * Shared data contracts for TurnOver.
 *
 * The UI only depends on these types. Today they are satisfied by the sample
 * dataset in `src/lib/data`; the backend can replace that module with real
 * API calls without touching components, as long as the shapes stay the same.
 */

export type Range = { low: number; high: number };

export type Confidence = "low" | "medium" | "high";

/** Where a number came from. Every estimate in the UI shows one of these. */
export type SourceRef = {
  label: string;
  /** ISO date the figure was retrieved or last checked. */
  date: string;
  kind: "sample" | "open-data" | "listing" | "user";
  url?: string;
};

export type Strategy = "buy-to-rent" | "lease-sublet";

/** Where the property sits in the user's pipeline (the "CRM" part). */
export type PipelineStatus = "owned" | "analyzing" | "watching";

export type PropertyType =
  | "duplex"
  | "triplex"
  | "semi-detached"
  | "detached"
  | "townhouse"
  | "condo"
  | "bungalow"
  | "mixed-use"
  | "apartment";

export type Comparable = {
  id: string;
  label: string;
  beds: number;
  baths: number;
  sqft: number;
  /** Asking rent per month, CAD. */
  rent: number;
  distanceKm: number;
  listedOn: string;
  source: SourceRef;
};

export type UpgradeCategory =
  | "kitchen"
  | "bathroom"
  | "flooring"
  | "energy"
  | "suite"
  | "laundry"
  | "exterior";

export type UpgradeOption = {
  id: string;
  title: string;
  category: UpgradeCategory;
  summary: string;
  costs: {
    materials: Range;
    labour: Range;
    permits: Range;
  };
  /** Weeks the unit is expected to be out of service. */
  weeksOfWork: number;
  /** True when the unit cannot be rented while the work happens. */
  vacantDuringWork: boolean;
  /** Estimated monthly rent uplift once complete, CAD. */
  rentUplift: Range;
  confidence: Confidence;
};

export type DemandAnchorKind = "transit" | "campus" | "employment";

export type DemandAnchor = {
  id: string;
  kind: DemandAnchorKind;
  name: string;
  short: string;
  lat: number;
  lng: number;
};

export type HeadLease = {
  /** Rent the investor would pay the owner each month, CAD. */
  monthlyRent: number;
  termMonths: number;
  /** Written landlord consent to sublet. Nothing is treated as permitted until verified. */
  permission: "verified" | "unverified";
  furnishingBudget: number;
};

export type Property = {
  id: string;
  slug: string;
  /** Short spoken name, e.g. "the Annex duplex". Used by the assistant. */
  nickname: string;
  title: string;
  /** Approximate location only; sample data never uses a real street address. */
  locationLabel: string;
  neighbourhood: string;
  city: string;
  lat: number;
  lng: number;
  type: PropertyType;
  strategy: Strategy;
  status: PipelineStatus;
  units: number;
  beds: number;
  baths: number;
  sqft: number;
  yearBuilt: number;
  photo: string;
  gallery: string[];
  /** Purchase price or current value estimate, CAD. Absent for lease-and-sublet. */
  price?: number;
  headLease?: HeadLease;
  /** Existing mortgage on a property the user already owns. */
  financing?: { balance: number; ratePct: number; yearsRemaining: number };
  /** Rent currently collected per month across all units (owned properties). */
  currentRent?: number;
  rent: {
    range: Range;
    confidence: Confidence;
    asOf: string;
    comparables: Comparable[];
  };
  expenses: {
    propertyTaxAnnual?: number;
    insuranceAnnual?: number;
    condoFeesMonthly?: number;
    utilitiesMonthly?: number;
  };
  /** Expense lines the estimate does not have a figure for yet. */
  missingExpenses: string[];
  demand: {
    /** Market vacancy rate for the zone, percent. */
    vacancyPct: number;
    walkToTransitMin: number;
    notes: string;
  };
  upgrades: UpgradeOption[];
  source: SourceRef;
};

/** User-editable assumptions. Every calculation takes these as input. */
export type Assumptions = {
  downPaymentPct: number;
  ratePct: number;
  amortYears: number;
  vacancyPct: number;
  /** Maintenance reserve as a percentage of rent. */
  maintenancePct: number;
  /** Property management fee as a percentage of collected rent. */
  managementPct: number;
  /** Contingency added on top of renovation costs, percent. */
  contingencyPct: number;
  /** Purchase closing costs as a percentage of price. */
  closingCostPct: number;
};

export type CashFlowLine = {
  key: string;
  label: string;
  /** Monthly amount. Income positive, costs negative. */
  amount: number;
  note?: string;
};

export type CashFlow = {
  rent: number;
  lines: CashFlowLine[];
  /** Net operating income per month, before financing. */
  noi: number;
  /** Monthly cash flow after financing or head-lease rent. */
  net: number;
  annualNet: number;
  cashInvested: number;
  /** Annual NOI / price, percent. Undefined for lease-and-sublet. */
  capRatePct?: number;
  /** Annual cash flow / cash invested, percent. */
  cashOnCashPct?: number;
};

export type UpgradeEconomics = {
  propertyId: string;
  upgradeId: string;
  cost: Range;
  breakdown: {
    materials: Range;
    labour: Range;
    permits: Range;
    contingency: Range;
    lostRent: Range;
  };
  annualUplift: Range;
  /** Years to recover the cost. low = best case, high = worst case. */
  paybackYears: Range;
  /** Annual uplift / cost, percent. low = worst case, high = best case. */
  roiPct: Range;
};

export type PlanGoal = "roi" | "payback" | "uplift";

export type PlanItem = UpgradeEconomics & {
  property: Pick<Property, "id" | "slug" | "nickname" | "title" | "photo" | "neighbourhood">;
  upgrade: UpgradeOption;
  /** True when this option is part of the recommended plan. */
  selected: boolean;
  /** True when the worst-case cost alone exceeds the budget. */
  overBudget: boolean;
};

export type BudgetPlan = {
  budget: number;
  goal: PlanGoal;
  items: PlanItem[];
  selected: PlanItem[];
  totals: {
    cost: Range;
    annualUplift: Range;
    paybackYears: Range;
    roiPct: Range;
    unspent: number;
  };
};

export type SavedScenario = {
  id: string;
  name: string;
  createdAt: string;
  budget: number;
  goal: PlanGoal;
  upgradeKeys: string[];
  totals: BudgetPlan["totals"];
};
