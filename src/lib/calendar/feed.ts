import { readBodyBytes } from "../http/json-body.ts";
import { CALENDAR_LIMIT, validateCalendarUrl } from "./rental-calendar.ts";

export async function fetchCalendarSource(value: string) {
  const calendar = await fetch(validateCalendarUrl(value), {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000),
  });
  if (!calendar.ok) throw new Error("Calendar subscription failed.");
  return new TextDecoder().decode(await readBodyBytes(calendar, CALENDAR_LIMIT));
}
