import type { BudgetPlan, BudgetPlanRequest, PropertySummary, UpgradeRecommendation } from "../../contracts/turnover.ts";
import { getSampleProperties, getSampleUpgrades, type UpgradeOption } from "../fixtures/properties.ts";

export class ValidationError extends Error {}

type PropertyCatalogue = { properties: PropertySummary[]; upgrades: UpgradeOption[]; missingAmenityRecords?: string[] };

export function validateBudgetRequest(value: unknown, properties = getSampleProperties()): Required<BudgetPlanRequest> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ValidationError("Provide a budget and selected property IDs.");
  const { budgetCents, propertyIds, objective = "annual-income" } = value as Record<string, unknown>;
  if (typeof budgetCents !== "number" || !Number.isSafeInteger(budgetCents) || budgetCents < 1 || budgetCents > 100000000) {
    throw new ValidationError("Budget must be a whole number of CAD cents between 1 and 100,000,000.");
  }
  if (!Array.isArray(propertyIds) || propertyIds.length === 0 || propertyIds.length > 20 || propertyIds.some((id) => typeof id !== "string")) {
    throw new ValidationError("Select between 1 and 20 property IDs.");
  }
  const ids = propertyIds as string[];
  const known = new Set(properties.map((p) => p.id));
  if (new Set(ids).size !== ids.length) throw new ValidationError("Property IDs must be unique.");
  if (ids.some((id) => !known.has(id))) throw new ValidationError("One or more property IDs are unknown. Load the property list first.");
  if (objective !== "annual-income" && objective !== "highest-roi") {
    throw new ValidationError("Choose annual-income or highest-roi as the planning objective.");
  }
  return { budgetCents, propertyIds: [...ids], objective };
}

const cost = (option: UpgradeOption) => Object.values(option.costs).reduce((sum, amount) => sum + amount, 0);
const round = (value: number) => Math.round(value * 100) / 100;

function recommendation(option: UpgradeOption, properties: PropertySummary[]): UpgradeRecommendation {
  const totalCents = cost(option);
  const { lowCents, highCents } = option.annualNetIncrease;
  const property = properties.find((item) => item.id === option.propertyId)!;
  return {
    id: option.id, propertyId: option.propertyId, propertyName: property.name, title: option.title, rationale: option.rationale,
    costs: { ...option.costs, totalCents },
    estimatedAnnualNetIncomeIncrease: { ...option.annualNetIncrease },
    estimatedAnnualReturnPercent: { low: round(lowCents / totalCents * 100), high: round(highCents / totalCents * 100) },
    estimatedPaybackMonths: lowCents > 0 && highCents > 0 ? { low: round(totalCents / highCents * 12), high: round(totalCents / lowCents * 12) } : null,
    ...(option.basis ? { basis: option.basis } : {}),
    ...(option.amenity ? { amenity: option.amenity } : {}),
    sources: option.sources ?? property.sources,
    assumptions: option.assumptions ?? (property.sources[0]?.kind === "user-provided" ? [
      "Costs and recurring net benefits use your entries. Include incremental expenses and lost rent in your estimate.",
    ] : [
      "Fictional scenario with illustrative costs and returns.",
      "Annual net uplift includes modeled rent changes or savings less incremental ongoing expenses; it excludes appreciation and income tax.",
      "Assumes the work is permitted, feasible and completed between tenancies. Confirm actual costs, permissions and applicable rent rules before acting.",
      "Income benefits are assumed additive across different work groups; kitchen refresh and rebuild are mutually exclusive.",
    ]),
  };
}

export function generateBudgetPlan(input: unknown, catalogue?: PropertyCatalogue): BudgetPlan {
  const properties = catalogue?.properties ?? getSampleProperties();
  const request = validateBudgetRequest(input, properties);
  const selected = properties.filter((p) => request.propertyIds.includes(p.id));
  const eligible = new Set(selected.filter((p) => p.strategy !== "lease-to-sublet" || p.subletPermission === "verified").map((p) => p.id));
  const candidates = (catalogue?.upgrades ?? getSampleUpgrades()).filter((option) => eligible.has(option.propertyId) && cost(option) <= request.budgetCents);

  // Exhaustive subset search is bounded by the seven fixed demo options. Revisit
  // this algorithm before accepting a provider-supplied or user-sized catalogue.
  // Exact comparison of two single options by the request objective.
  function ranksAbove(a: UpgradeOption, b: UpgradeOption) {
    const [ca, cb] = [cost(a), cost(b)];
    const [ia, ib] = [a.annualNetIncrease.lowCents, b.annualNetIncrease.lowCents];
    if (request.objective === "highest-roi") {
      const difference = BigInt(ia) * BigInt(cb) - BigInt(ib) * BigInt(ca);
      if (difference !== BigInt(0)) return difference > BigInt(0);
    } else if (ia !== ib) return ia > ib;
    return ca !== cb ? ca < cb : a.id < b.id;
  }
  let best: UpgradeOption[] = [];
  let bestIncome = 0;
  let bestCost = 0;
  function improvesPlan(spent: number, income: number) {
    if (income <= 0 || spent <= 0) return false;
    if (!bestCost) return true;
    if (request.objective === "highest-roi") {
      // Compare exact fractions before rounding percentages for display.
      const difference = BigInt(income) * BigInt(bestCost) - BigInt(bestIncome) * BigInt(spent);
      return difference > BigInt(0) || (difference === BigInt(0) && spent < bestCost);
    }
    return income > bestIncome || (income === bestIncome && spent < bestCost);
  }
  function visit(index: number, chosen: UpgradeOption[], groups: Set<string>, spent: number, income: number) {
    if (improvesPlan(spent, income)) {
      best = [...chosen]; bestIncome = income; bestCost = spent;
    }
    if (index === candidates.length) return;
    const candidate = candidates[index];
    visit(index + 1, chosen, groups, spent, income);
    const nextCost = spent + cost(candidate);
    if (nextCost <= request.budgetCents && !groups.has(candidate.group)) {
      visit(index + 1, [...chosen, candidate], new Set([...groups, candidate.group]), nextCost, income + candidate.annualNetIncrease.lowCents);
    }
  }
  if (catalogue) {
    for (const option of candidates) {
      const spent = cost(option);
      if (improvesPlan(spent, option.annualNetIncrease.lowCents)) {
        best = [option];
        bestIncome = option.annualNetIncrease.lowCents;
        bestCost = spent;
      }
    }
  } else {
    visit(0, [], new Set(), 0, 0);
  }
  const chosen = new Set(best.map((option) => option.id));
  const alternatives = catalogue ? candidates
    .filter((option) => !chosen.has(option.id) && option.annualNetIncrease.lowCents > 0)
    .sort((a, b) => ranksAbove(a, b) ? -1 : ranksAbove(b, a) ? 1 : 0)
    .slice(0, 5).map((option) => recommendation(option, properties)) : undefined;
  const recommendations = best.map((option) => recommendation(option, properties)).sort((a, b) => b.estimatedAnnualReturnPercent.low - a.estimatedAnnualReturnPercent.low || a.id.localeCompare(b.id));
  const highIncome = best.reduce((total, option) => total + option.annualNetIncrease.highCents, 0);
  const objective = request.objective;
  return {
    currency: "CAD", objective, budgetCents: request.budgetCents, totalCostCents: bestCost,
    estimatedAnnualNetIncomeIncrease: { lowCents: bestIncome, highCents: highIncome },
    estimatedAnnualReturnPercent: bestCost ? { low: round(100 * bestIncome / bestCost), high: round(100 * highIncome / bestCost) } : null,
    unallocatedCents: request.budgetCents - bestCost, recommendations, ...(alternatives ? { alternatives } : {}), dataMode: catalogue ? "user-provided" : "sample",
    explanation: recommendations.length
      ? objective === "highest-roi"
        ? "This plan gives the highest estimated annual net income per dollar spent, using the lower end of each estimate. If returns tie, the plan keeps more of your budget available."
        : "This plan gives the largest estimated annual net income increase within your budget, using the lower end of each estimate. Ties favor the lower project cost."
      : "No eligible improvement fits this budget. Keep the budget unallocated or review the selected properties and permissions.",
    limitations: [
      ...(catalogue ? [
        "Compares individual upgrades: your saved quotes and estimates for amenities each property is missing. Annual ROI is the conservative annual net gain divided by the total one-time cost.",
        ...(catalogue.upgrades.some((option) => option.basis === "estimate") ? ["Estimates use typical Ontario costs, scaled to each property's rent, bedrooms, condition and area quality. Get a quote before committing."] : []),
        ...(catalogue.missingAmenityRecords?.length ? [`Record current amenities for ${catalogue.missingAmenityRecords.length} more ${catalogue.missingAmenityRecords.length === 1 ? "property" : "properties"} to include their upgrade estimates.`] : []),
      ] : [
        "Properties, prices and income benefits come from the fictional sample portfolio.",
        "The sample comparison assumes independent upgrades have additive benefits.",
      ]),
      ...(selected.some((p) => p.strategy === "lease-to-sublet" && p.subletPermission !== "verified") ? ["Sublet properties require verified permission before their upgrades are eligible."] : []),
    ],
  };
}
