/** Shared interfaces for the property API, planner and dashboard. */
export type MoneyRange = { lowCents: number; highCents: number };
export type PropertyStrategy = "buy-to-rent" | "lease-to-sublet";
export type RequestStatus = "idle" | "loading" | "success" | "error";

export type EvidenceSource = {
  label: string;
  kind: "sample" | "user-provided" | "listing" | "public-data" | "contractor-quote" | "estimate";
  url: string | null;
  observedAt: string;
};

export type PropertySummary = {
  id: string;
  name: string;
  location: string;
  strategy: PropertyStrategy;
  subletPermission: "not-applicable" | "unverified" | "verified";
  estimatedMonthlyRent: MoneyRange;
  estimatedMonthlyOperatingCosts: MoneyRange;
  estimatedMonthlyFinancingOrLeaseCost: MoneyRange;
  estimatedMonthlyCashFlow: MoneyRange;
  sources: EvidenceSource[];
  assumptions: string[];
};

export type PlanningObjective = "annual-income" | "highest-roi";

export type BudgetPlanRequest = {
  budgetCents: number;
  propertyIds: string[];
  objective?: PlanningObjective;
};

export type UpgradeRecommendation = {
  id: string;
  propertyId: string;
  propertyName: string;
  title: string;
  rationale: string;
  costs: {
    materialsCents: number;
    laborCents: number;
    permitsCents: number;
    contingencyCents: number;
    lostRentCents: number;
    totalCents: number;
  };
  estimatedAnnualNetIncomeIncrease: MoneyRange;
  estimatedAnnualReturnPercent: { low: number; high: number };
  estimatedPaybackMonths: { low: number; high: number } | null;
  assumptions: string[];
  sources: EvidenceSource[];
  /** quote: your saved quote. estimate: Turnover's estimate for a missing amenity. */
  basis?: "sample" | "quote" | "estimate";
  amenity?: string;
};

export type BudgetPlan = {
  currency: "CAD";
  objective: PlanningObjective;
  estimatedAnnualNetIncomeIncrease: MoneyRange;
  estimatedAnnualReturnPercent: { low: number; high: number } | null;
  budgetCents: number;
  totalCostCents: number;
  unallocatedCents: number;
  recommendations: UpgradeRecommendation[];
  /** Other eligible upgrades that fit the budget, best first by the same objective. */
  alternatives?: UpgradeRecommendation[];
  explanation: string;
  dataMode: "sample" | "user-provided" | "live";
  limitations: string[];
};

export type ApiResponse<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: "VALIDATION_ERROR" | "NOT_CONFIGURED" | "UPSTREAM_ERROR" | "INTERNAL_ERROR";
        message: string;
      };
    };

export type PropertiesResponse = ApiResponse<{
  properties: PropertySummary[];
  currency: "CAD";
  dataMode: "sample" | "user-provided" | "live";
}>;
export type BudgetPlanResponse = ApiResponse<BudgetPlan>;

export type VoiceState = {
  availability: "unconfigured" | "ready" | "error";
  status: "idle" | "listening" | "processing";
  transcript: string;
  error: string | null;
};

/** The app UI renders these props; Rayan's controller owns effects and requests. */
export type TurnoverDashboardViewProps = {
  properties: PropertySummary[];
  propertiesStatus: RequestStatus;
  propertiesError: string | null;
  request: BudgetPlanRequest;
  planStatus: RequestStatus;
  plan: BudgetPlan | null;
  planError: string | null;
  voice: VoiceState;
  onBudgetChange: (budgetCents: number) => void;
  onToggleProperty: (propertyId: string) => void;
  onSubmit: () => void;
  onRetryProperties: () => void;
  onStartVoice: () => void;
  onStopVoice: () => void;
};
