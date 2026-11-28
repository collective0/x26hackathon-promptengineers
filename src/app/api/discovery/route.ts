import { readJsonBody } from "../../../lib/http/json-body.ts";
import { findRentalMarket } from "../../../lib/discovery/rentals.ts";
import { ValidationError } from "../../../lib/planning/budget-plan.ts";

export async function POST(request: Request) {
  try {
    const data = await findRentalMarket(await readJsonBody(request));
    return Response.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const invalid = error instanceof ValidationError;
    return Response.json({ ok: false, error: { code: invalid ? "VALIDATION_ERROR" : "UPSTREAM_ERROR",
      message: invalid ? error.message : "The rental search could not be completed." } }, { status: invalid ? 400 : 502 });
  }
}
