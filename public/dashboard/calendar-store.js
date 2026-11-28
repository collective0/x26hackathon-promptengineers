import { syncVoiceOSWorkspace } from "./voiceos-sync.js";

const eventsKey = "turnover:calendar-events:1";
const feedKey = "turnover:calendar-feed:1";
export const calendarChangeEvent = "turnover-calendar-change";

export function readCalendarText() {
  try { return window.localStorage.getItem(eventsKey) ?? "[]"; }
  catch { return "[]"; }
}

/** @param {string} [raw] @returns {import("../../src/lib/calendar/rental-calendar.ts").RentalEvent[]} */
export function readCalendarEvents(raw = readCalendarText()) {
  try {
    const events = JSON.parse(raw);
    return Array.isArray(events) ? events : [];
  } catch { return []; }
}

export function voiceOSCalendarSnapshot() {
  try {
    const sourceUrl = window.sessionStorage.getItem(feedKey);
    return { events: readCalendarEvents(), ...(sourceUrl ? { sourceUrl } : {}) };
  } catch { return { events: readCalendarEvents() }; }
}

/** @param {import("../../src/lib/calendar/rental-calendar.ts").RentalEvent[]} events @param {string | null} sourceUrl */
export function saveCalendarEvents(events, sourceUrl) {
  try {
    window.localStorage.setItem(eventsKey, JSON.stringify(events));
    if (sourceUrl) window.sessionStorage.setItem(feedKey, sourceUrl);
    else window.sessionStorage.removeItem(feedKey);
    window.dispatchEvent(new Event(calendarChangeEvent));
  } catch { /* A calendar can still be used in the current tab if storage is blocked. */ }
  syncVoiceOSWorkspace({ calendar: { events, sourceUrl } });
}

/** @param {() => void} onChange */
export function subscribeCalendar(onChange) {
  const storage = (event) => { if (event.key === eventsKey || event.key === null) onChange(); };
  window.addEventListener("storage", storage);
  window.addEventListener(calendarChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(calendarChangeEvent, onChange);
  };
}
