import { z } from "zod";
import { AreaLookupError, geocodeOntario, lookupAreaQuality } from "../../../lib/area/quality.ts";
import { readJsonBody } from "../../../lib/http/json-body.ts";
import { ValidationError } from "../../../lib/planning/budget-plan.ts";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  address: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(60),
  coordinates: z.object({ lat: z.number().min(41).max(57), lng: z.number().min(-96).max(-74) }).optional(),
}).strict();

/** Scores the amenities around one saved address. The browser saves the result on that property. */
export async function POST(request: Request) {
  try {
    const parsed = requestSchema.safeParse(await readJsonBody(request, 2048));
    if (!parsed.success) throw new ValidationError("Send a street address and Ontario city.");
    const { address, city } = parsed.data;
    const coordinates = parsed.data.coordinates ?? await geocodeOntario(address, city);
    const area = await lookupAreaQuality(coordinates);
    return Response.json({ ok: true, data: { area, coordinates } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const invalid = error instanceof ValidationError;
    const upstream = error instanceof AreaLookupError;
    return Response.json({ ok: false, error: {
      code: invalid ? "VALIDATION_ERROR" : "UPSTREAM_ERROR",
      message: invalid || upstream ? error.message : "The area lookup could not be completed.",
    } }, { status: invalid ? 400 : 502 });
  }
}
