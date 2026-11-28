import { readBodyBytes, readJsonBody } from "../../../lib/http/json-body.ts";
import { CALENDAR_LIMIT, parseRentalCalendar } from "../../../lib/calendar/rental-calendar.ts";
import { fetchCalendarSource } from "../../../lib/calendar/feed.ts";
import { ValidationError } from "../../../lib/planning/budget-plan.ts";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    let source: string;
    if (request.headers.get("content-type")?.split(";")[0] === "text/calendar") {
      source = new TextDecoder().decode(await readBodyBytes(request, CALENDAR_LIMIT));
    } else {
      const body = await readJsonBody(request);
      if (!body || typeof body !== "object" || !("url" in body) || typeof body.url !== "string" || body.url.length > 2000) {
        throw new ValidationError("Enter an iCal subscription link or upload a calendar export.");
      }
      source = await fetchCalendarSource(body.url);
    }
    return Response.json({ ok: true, data: { events: parseRentalCalendar(source), checkedAt: new Date().toISOString() } }, { headers });
  } catch (error) {
    const invalid = error instanceof ValidationError;
    return Response.json({ ok: false, error: { code: invalid ? "VALIDATION_ERROR" : "UPSTREAM_ERROR",
      message: invalid ? error.message : "The calendar could not be reached. Check the subscription link or import an .ics export." } },
    { status: invalid ? 400 : 502, headers });
  }
}
