import type { PropertiesResponse } from "../../../contracts/turnover.ts";
import { getSamplePortfolio } from "../../../lib/fixtures/properties.ts";

export function GET() {
  const body: PropertiesResponse = { ok: true, data: getSamplePortfolio() };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
