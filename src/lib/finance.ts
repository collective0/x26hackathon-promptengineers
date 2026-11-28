import type {
  Assumptions,
  BudgetPlan,
  CashFlow,
  CashFlowLine,
  PlanGoal,
  PlanItem,
  Property,
  Range,
  UpgradeEconomics,
  UpgradeOption,
} from "@/contracts/property";

/**
 * All money maths for TurnOver lives here as pure functions so the same
 * logic can run in the browser, on the server, or behind a voice tool.
 * Every result is an estimate built from the inputs it is given.
 */

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  downPaymentPct: 20,
  ratePct: 4.89,
  amortYears: 25,
  vacancyPct: 3,
  maintenancePct: 6,
  managementPct: 0,
  contingencyPct: 12,
  closingCostPct: 1.5,
};

export const WEEKS_PER_MONTH = 52 / 12;

export const mid = (r: Range) => (r.low + r.high) / 2;
export const addRange = (a: Range, b: Range): Range => ({ low: a.low + b.low, high: a.high + b.high });
export const scaleRange = (r: Range, k: number): Range => ({ low: r.low * k, high: r.high * k });
const round = (n: number) => Math.round(n);

/**
 * Monthly payment on a Canadian fixed-rate mortgage. Posted rates compound
 * semi-annually, so the monthly rate is derived from the half-year rate.
 */
export function monthlyMortgagePayment(principal: number, annualRatePct: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  const n = Math.round(years * 12);
  const r = Math.pow(1 + annualRatePct / 100 / 2, 1 / 6) - 1;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - Math.pow(1 + r, -n));
}

/** The rent a cash-flow statement should start from when none is given. */
export function baseRent(property: Property): number {
  return property.currentRent ?? mid(property.rent.range);
}

export function cashFlow(property: Property, a: Assumptions, rentOverride?: number): CashFlow {
  const rent = rentOverride ?? baseRent(property);
  const lines: CashFlowLine[] = [];
  const cost = (key: string, label: string, monthly: number, note?: string) => {
    if (monthly > 0) lines.push({ key, label, amount: -monthly, note });
  };

  lines.push({
    key: "rent",
    label: property.strategy === "lease-sublet" ? "Sublet rent" : "Rent",
    amount: rent,
    note: property.currentRent && rentOverride === undefined ? "Collected today" : "Estimated",
  });

  const vacancy = (rent * a.vacancyPct) / 100;
  cost("vacancy", "Vacancy allowance", vacancy, `${a.vacancyPct}% of rent`);
  cost("tax", "Property tax", (property.expenses.propertyTaxAnnual ?? 0) / 12);
  cost("insurance", "Insurance", (property.expenses.insuranceAnnual ?? 0) / 12);
  cost("condo", "Condo fees", property.expenses.condoFeesMonthly ?? 0);
  cost("utilities", "Utilities", property.expenses.utilitiesMonthly ?? 0);
  cost("maintenance", "Maintenance reserve", (rent * a.maintenancePct) / 100, `${a.maintenancePct}% of rent`);
  cost("management", "Management fee", ((rent - vacancy) * a.managementPct) / 100, `${a.managementPct}% of collected rent`);

  const noi = lines.reduce((sum, l) => sum + l.amount, 0);

  let cashInvested = 0;
  if (property.strategy === "lease-sublet" && property.headLease) {
    cost("head-lease", "Head-lease rent", property.headLease.monthlyRent, "Paid to the owner");
    // First and last month's rent plus furnishing.
    cashInvested = property.headLease.monthlyRent * 2 + property.headLease.furnishingBudget;
  } else if (property.financing) {
    const pay = monthlyMortgagePayment(
      property.financing.balance,
      property.financing.ratePct,
      property.financing.yearsRemaining,
    );
    cost("financing", "Mortgage payment", pay, `${property.financing.ratePct}% on the current balance`);
    cashInvested = Math.max((property.price ?? 0) - property.financing.balance, 0);
  } else if (property.price) {
    const down = (property.price * a.downPaymentPct) / 100;
    const pay = monthlyMortgagePayment(property.price - down, a.ratePct, a.amortYears);
    cost("financing", "Mortgage payment", pay, `${a.downPaymentPct}% down, ${a.ratePct}% over ${a.amortYears} years`);
    cashInvested = down + (property.price * a.closingCostPct) / 100;
  }

  const net = lines.reduce((sum, l) => sum + l.amount, 0);
  const annualNet = net * 12;

  return {
    rent,
    lines: lines.map((l) => ({ ...l, amount: round(l.amount) })),
    noi: round(noi),
    net: round(net),
    annualNet: round(annualNet),
    cashInvested: round(cashInvested),
    capRatePct: property.price ? (noi * 12 * 100) / property.price : undefined,
    cashOnCashPct: cashInvested > 0 ? (annualNet * 100) / cashInvested : undefined,
  };
}

/** Cash flow at the low and high end of the estimated rent range. */
export function cashFlowRange(property: Property, a: Assumptions): Range {
  return {
    low: cashFlow(property, a, property.rent.range.low).net,
    high: cashFlow(property, a, property.rent.range.high).net,
  };
}

/**
 * The down payment (percent) at which estimated cash flow reaches zero at the
 * midpoint rent. Returns undefined when it does not apply or cannot be reached.
 */
export function breakEvenDownPaymentPct(property: Property, a: Assumptions): number | undefined {
  if (!property.price || property.financing || property.strategy !== "buy-to-rent") return undefined;
  const target = (pct: number) => cashFlow(property, { ...a, downPaymentPct: pct }, mid(property.rent.range)).net;
  if (target(100) < 0) return undefined;
  let lo = 0;
  let hi = 100;
  for (let i = 0; i < 24; i += 1) {
    const m = (lo + hi) / 2;
    if (target(m) >= 0) hi = m;
    else lo = m;
  }
  return Math.round(hi * 10) / 10;
}

export function upgradeEconomics(property: Property, upgrade: UpgradeOption, a: Assumptions): UpgradeEconomics {
  const { materials, labour, permits } = upgrade.costs;
  const base = addRange(addRange(materials, labour), permits);
  const contingency = scaleRange(base, a.contingencyPct / 100);

  const unitRent = scaleRange(property.rent.range, 1 / Math.max(property.units, 1));
  const lostRent: Range = upgrade.vacantDuringWork
    ? scaleRange(unitRent, upgrade.weeksOfWork / WEEKS_PER_MONTH)
    : { low: 0, high: 0 };

  const cost = addRange(addRange(base, contingency), lostRent);
  const annualUplift = scaleRange(upgrade.rentUplift, 12 * (1 - a.vacancyPct / 100));

  const safe = (n: number) => (n > 0 ? n : Number.POSITIVE_INFINITY);
  return {
    propertyId: property.id,
    upgradeId: upgrade.id,
    cost: { low: round(cost.low), high: round(cost.high) },
    breakdown: {
      materials,
      labour,
      permits,
      contingency: { low: round(contingency.low), high: round(contingency.high) },
      lostRent: { low: round(lostRent.low), high: round(lostRent.high) },
    },
    annualUplift: { low: round(annualUplift.low), high: round(annualUplift.high) },
    paybackYears: {
      low: cost.low / safe(annualUplift.high),
      high: cost.high / safe(annualUplift.low),
    },
    roiPct: {
      low: (annualUplift.low * 100) / safe(cost.high),
      high: (annualUplift.high * 100) / safe(cost.low),
    },
  };
}

export const planKey = (propertyId: string, upgradeId: string) => `${propertyId}:${upgradeId}`;

const goalScore = (item: PlanItem | UpgradeEconomics, goal: PlanGoal): number => {
  if (goal === "payback") return -mid(item.paybackYears);
  if (goal === "uplift" && "upgrade" in item) return mid(item.upgrade.rentUplift);
  if (goal === "uplift") return mid(item.annualUplift);
  return mid(item.roiPct);
};

/**
 * Answers "I have $X, which of my properties should I improve?".
 *
 * Every upgrade on every owned property is costed, then the combination with
 * the strongest estimated result is chosen from those that still fit the
 * budget at the HIGH end of their cost range, so the plan holds in the
 * cautious case. With a handful of options an exhaustive search is exact.
 */
export function planBudget(
  properties: Property[],
  budget: number,
  goal: PlanGoal,
  a: Assumptions,
): BudgetPlan {
  const owned = properties.filter((p) => p.status === "owned");
  const all: PlanItem[] = owned.flatMap((property) =>
    property.upgrades.map((upgrade) => {
      const econ = upgradeEconomics(property, upgrade, a);
      return {
        ...econ,
        property: {
          id: property.id,
          slug: property.slug,
          nickname: property.nickname,
          title: property.title,
          photo: property.photo,
          neighbourhood: property.neighbourhood,
        },
        upgrade,
        selected: false,
        overBudget: econ.cost.high > budget,
      };
    }),
  );

  const candidates = all.filter((i) => !i.overBudget).slice(0, 18);
  let bestMask = 0;
  let bestScore = -Infinity;
  let bestCost = Infinity;
  for (let mask = 1; mask < 1 << candidates.length; mask += 1) {
    let cost = 0;
    let uplift = 0;
    let upliftPerMonth = 0;
    let slowestPayback = 0;
    for (let i = 0; i < candidates.length; i += 1) {
      if (mask & (1 << i)) {
        cost += candidates[i].cost.high;
        uplift += mid(candidates[i].annualUplift);
        upliftPerMonth += mid(candidates[i].upgrade.rentUplift);
        slowestPayback = Math.max(slowestPayback, mid(candidates[i].paybackYears));
      }
    }
    if (cost > budget || cost <= 0) continue;

    // Each goal optimises something genuinely different:
    //   roi      the most cash flow a year for each dollar the plan costs
    //   payback  no slow earners: the plan whose slowest item pays back soonest
    //   uplift   the largest rent increase a month, whatever it costs
    const score =
      goal === "roi" ? uplift / cost : goal === "payback" ? -slowestPayback : upliftPerMonth;

    // On a tie, "payback" and "roi" prefer the plan that puts more of the
    // budget to work; "uplift" prefers the cheaper way to the same uplift.
    const better =
      score > bestScore ||
      (score === bestScore && (goal === "uplift" ? cost < bestCost : cost > bestCost));
    if (better) {
      bestScore = score;
      bestMask = mask;
      bestCost = cost;
    }
  }

  const chosen = new Set(
    candidates.filter((_, i) => bestMask & (1 << i)).map((i) => planKey(i.propertyId, i.upgradeId)),
  );
  const items = all
    .map((i) => ({ ...i, selected: chosen.has(planKey(i.propertyId, i.upgradeId)) }))
    .sort((x, y) => {
      if (x.selected !== y.selected) return x.selected ? -1 : 1;
      if (x.overBudget !== y.overBudget) return x.overBudget ? 1 : -1;
      return goalScore(y, goal) - goalScore(x, goal);
    });
  const selected = items.filter((i) => i.selected);

  const cost = selected.reduce<Range>((s, i) => addRange(s, i.cost), { low: 0, high: 0 });
  const annualUplift = selected.reduce<Range>((s, i) => addRange(s, i.annualUplift), { low: 0, high: 0 });
  const safe = (n: number) => (n > 0 ? n : Number.POSITIVE_INFINITY);

  return {
    budget,
    goal,
    items,
    selected,
    totals: {
      cost,
      annualUplift,
      paybackYears: selected.length
        ? { low: cost.low / safe(annualUplift.high), high: cost.high / safe(annualUplift.low) }
        : { low: 0, high: 0 },
      roiPct: selected.length
        ? { low: (annualUplift.low * 100) / safe(cost.high), high: (annualUplift.high * 100) / safe(cost.low) }
        : { low: 0, high: 0 },
      unspent: Math.max(budget - cost.high, 0),
    },
  };
}

export type LeaseScenario = {
  id: "twelve" | "academic" | "monthly";
  label: string;
  monthlyRent: number;
  vacantMonths: number;
  turnoversPerYear: number;
  turnoverCost: number;
  annualRevenue: number;
  annualTurnoverCost: number;
  annualNet: number;
  assumption: string;
};

/**
 * Lease-length trade-offs: a higher monthly rent usually comes with more
 * empty weeks and more turnovers. The multipliers are illustrative starting
 * points, and lease terms are always subject to provincial tenancy rules.
 */
export function leaseScenarios(property: Property, a: Assumptions): LeaseScenario[] {
  const rent = mid(property.rent.range);
  const baseVacant = (12 * a.vacancyPct) / 100;
  const build = (
    id: LeaseScenario["id"],
    label: string,
    rentK: number,
    vacantMonths: number,
    turnovers: number,
    turnoverK: number,
    assumption: string,
  ): LeaseScenario => {
    const monthlyRent = round(rent * rentK);
    const turnoverCost = round(rent * turnoverK);
    const annualRevenue = round(monthlyRent * (12 - vacantMonths));
    const annualTurnoverCost = round(turnovers * turnoverCost);
    return {
      id,
      label,
      monthlyRent,
      vacantMonths: Math.round(vacantMonths * 10) / 10,
      turnoversPerYear: turnovers,
      turnoverCost,
      annualRevenue,
      annualTurnoverCost,
      annualNet: annualRevenue - annualTurnoverCost,
      assumption,
    };
  };
  return [
    build("twelve", "12-month lease", 1, baseVacant, 0.5, 0.5, "Market rent, one turnover every two years."),
    build("academic", "8-month academic term", 1.06, baseVacant + 1.6, 1, 0.5, "6% premium, part of the summer empty, one turnover a year."),
    build("monthly", "Month-to-month, furnished", 1.18, baseVacant + 1.3, 3, 0.35, "18% premium, three turnovers a year, more empty weeks."),
  ];
}
