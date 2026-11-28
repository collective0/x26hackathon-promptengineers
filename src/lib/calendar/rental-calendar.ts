import ICAL from "ical.js";
import { ValidationError } from "../planning/budget-plan.ts";

export const CALENDAR_LIMIT = 1024 * 1024;
export type CalendarAction = "rent-reminder" | "new-lease" | "n4";
export type RentalEvent = { id: string; title: string; date: string; action: CalendarAction };
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" });

export function torontoDate(date = new Date()) {
  return dateFormat.format(date);
}

export function datePlusDays(date: string, days: number) {
  const instant = new Date(`${date}T00:00:00Z`);
  instant.setUTCDate(instant.getUTCDate() + days);
  return instant.toISOString().slice(0, 10);
}

function classify(title: string): CalendarAction | null {
  if (/\b(?:eviction|arrears|unpaid rent|non[- ]payment|n4)\b/i.test(title)) return "n4";
  if (/\b(?:new lease|lease starts?|lease begins?|lease signing|move[ -]in|lease renewal)\b/i.test(title)) return "new-lease";
  if (/\b(?:rent due|monthly rent|rent payment|rent reminder)\b/i.test(title)) return "rent-reminder";
  return null;
}

export function parseRentalCalendar(source: string, today = torontoDate()): RentalEvent[] {
  if (!/^\uFEFF?BEGIN:VCALENDAR\s*$/mi.test(source) || new TextEncoder().encode(source).byteLength > CALENDAR_LIMIT) {
    throw new ValidationError("Choose a valid iCal calendar under 1 MB.");
  }
  try {
    const calendar = new ICAL.Component(ICAL.parse(source.replace(/^\uFEFF/, "")));
    const events = calendar.getAllSubcomponents("vevent");
    const exceptions = new Map<string, ICAL.Component[]>();
    for (const component of events) {
      if (!component.hasProperty("recurrence-id")) continue;
      const uid = String(component.getFirstPropertyValue("uid"));
      exceptions.set(uid, [...exceptions.get(uid) ?? [], component]);
    }
    const earliest = datePlusDays(today, -60);
    const latest = datePlusDays(today, 90);
    const result: RentalEvent[] = [];
    let expansions = 20000;
    for (const component of events.slice(0, 1000)) {
      if (component.hasProperty("recurrence-id") || String(component.getFirstPropertyValue("status")).toUpperCase() === "CANCELLED") continue;
      const event = new ICAL.Event(component, { exceptions: exceptions.get(String(component.getFirstPropertyValue("uid"))) ?? [] });
      const title = String(event.summary ?? "").trim().slice(0, 180);
      const action = classify(title);
      if (!action || !event.startDate) continue;
      const dateOf = (time: ICAL.Time) => time.zone.tzid === "UTC" && !time.isDate ? torontoDate(time.toJSDate()) : time.toString().slice(0, 10);
      const add = (time: ICAL.Time, name = title, kind = action) => {
        const date = dateOf(time);
        if (date >= earliest && date <= latest) result.push({ id: `${result.length}-${date}`, title: name, date, action: kind });
      };
      if (!event.isRecurring()) { add(event.startDate); continue; }
      const times = event.iterator();
      while (expansions > 0) {
        expansions -= 1;
        const time = times.next();
        if (!time || dateOf(time) > latest) break;
        if (dateOf(time) < earliest) continue;
        const occurrence = event.getOccurrenceDetails(time);
        if (String(occurrence.item.component.getFirstPropertyValue("status")).toUpperCase() === "CANCELLED") continue;
        const name = String(occurrence.item.summary ?? title).trim().slice(0, 180);
        add(occurrence.startDate, name, classify(name) ?? action);
      }
    }
    return result.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 120);
  } catch {
    throw new ValidationError("The calendar could not be read. Check the iCal link or export.");
  }
}

export function validateCalendarUrl(value: string) {
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new ValidationError("Enter a Google Calendar or Outlook HTTPS iCal link."); }
  const google = url.hostname === "calendar.google.com" && /^\/calendar\/ical\/[^/]+\/(?:private-[a-z0-9_-]+|public)\/basic\.ics$/i.test(url.pathname);
  const outlook = ["outlook.office365.com", "outlook.live.com", "outlook.office.com"].includes(url.hostname)
    && /^\/owa\/calendar\/[a-z0-9@%_.\/-]+\/calendar\.ics$/i.test(url.pathname);
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash || (!google && !outlook)) {
    throw new ValidationError("Use the iCal subscription link from a Google Calendar or Outlook account you manage.");
  }
  return url;
}
