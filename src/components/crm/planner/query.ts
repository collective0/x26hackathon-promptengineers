import type { PlanGoal } from "@/contracts/property";

/**
 * The planner's address is its state: `/crm/planner?budget=10000&goal=roi`.
 * The server reads it, the client writes it back, and the assistant opens the
 * same links, so this module is shared by both sides and holds no React code.
 */

export const PLANNER_PATH = "/crm/planner";

export const BUDGET_MIN = 1_000;
export const BUDGET_MAX = 250_000;
export const DEFAULT_BUDGET = 10_000;
export const DEFAULT_GOAL: PlanGoal = "roi";

export const QUICK_BUDGETS = [5_000, 10_000, 25_000, 50_000];

export const GOALS: { id: PlanGoal; label: string; phrase: string; hint: string }[] = [
  {
    id: "roi",
    label: "Best return",
    phrase: "the strongest estimated return",
    hint: "The most estimated cash flow a year for each dollar the plan costs. The other options are ordered by return on cost.",
  },
  {
    id: "payback",
    label: "Fastest payback",
    phrase: "the fastest estimated payback",
    hint: "The plan whose slowest item earns its cost back soonest, so nothing in it is a long wait.",
  },
  {
    id: "uplift",
    label: "Largest rent uplift",
    phrase: "the largest estimated rent uplift",
    hint: "The largest estimated rent increase a month, whatever it costs. The other options are ordered by the size of the uplift.",
  },
];

export const goalLabel = (goal: PlanGoal) => GOALS.find((g) => g.id === goal)?.label ?? GOALS[0].label;
export const goalPhrase = (goal: PlanGoal) => GOALS.find((g) => g.id === goal)?.phrase ?? GOALS[0].phrase;

export const isGoal = (value: unknown): value is PlanGoal =>
  value === "roi" || value === "payback" || value === "uplift";

export const clampBudget = (n: number) => Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, Math.round(n)));

/** Accepts "10000", "10,000" or "$10,000"; anything unusable falls back to the default. */
export function parseBudget(raw: string | null | undefined): number {
  if (!raw) return DEFAULT_BUDGET;
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? clampBudget(n) : DEFAULT_BUDGET;
}

type Query = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export type PlannerQuery = { budget: number; goal: PlanGoal; save: boolean };

export function parsePlannerQuery(query: Query): PlannerQuery {
  const goal = first(query.goal);
  return {
    budget: parseBudget(first(query.budget)),
    goal: isGoal(goal) ? goal : DEFAULT_GOAL,
    save: first(query.save) === "1",
  };
}

export const plannerHref = (budget: number, goal: PlanGoal) => `${PLANNER_PATH}?budget=${budget}&goal=${goal}`;
