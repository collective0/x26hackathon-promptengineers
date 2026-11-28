import type { BudgetPlanResponse } from "../../../contracts/turnover.ts";
import { readJsonBody } from "../../../lib/http/json-body.ts";
import { generateBudgetPlan, ValidationError } from "../../../lib/planning/budget-plan.ts";

export async function POST(request: Request) {
  try {
    const body: BudgetPlanResponse = { ok: true, data: generateBudgetPlan(await readJsonBody(request)) };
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
