import type { BudgetPlanResponse } from "../../../contracts/turnover.ts";
import { readJsonBody } from "../../../lib/http/json-body.ts";
import { generateBudgetPlan, ValidationError } from "../../../lib/planning/budget-plan.ts";
import { parsePortfolio, portfolioCatalogue } from "../../../lib/planning/portfolio.ts";

export async function POST(request: Request) {
  try {
    const input = await readJsonBody(request, 96000);
    const entries = parsePortfolio(input && typeof input === "object" && "portfolio" in input ? input.portfolio : undefined);
    const body: BudgetPlanResponse = { ok: true, data: generateBudgetPlan(input, entries.length ? portfolioCatalogue(entries) : undefined) };
    return Response.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const invalid = error instanceof ValidationError;
    const body: BudgetPlanResponse = { ok: false, error: {
      code: invalid ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
      message: invalid ? error.message : "The improvement plan could not be generated. Please try again.",
    } };
    return Response.json(body, { status: invalid ? 400 : 500 });
  }
}
