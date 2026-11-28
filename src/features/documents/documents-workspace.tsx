"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { usePortfolio } from "@/features/portfolio/portfolio-storage";
import { generateRentalDraft, leaseSource, noticeInstructions, type DraftInput, type RentalDraft } from "@/lib/calendar/drafts";
import { datePlusDays, type CalendarAction, type RentalEvent } from "@/lib/calendar/rental-calendar";
import { downloadDraftPdf, downloadDraftText, downloadOntarioLease } from "./draft-download";
import { readCalendarEvents, readCalendarText, saveCalendarEvents, subscribeCalendar } from "../../../public/dashboard/calendar-store.js";

const input = "mt-1 block w-full rounded-lg border border-slate-400 bg-white px-3 py-2";
const panel = "space-y-4 rounded-xl border border-slate-300 bg-white p-5";
const button = "rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white disabled:opacity-50";
const labels: Record<CalendarAction, string> = {
  "rent-reminder": "Rent reminder",
  "new-lease": "New Ontario lease",
  n4: "Prepare Form N4 for overdue rent",
};

function exampleCalendar(today: string) {
  const calendarDate = (offset: number) => datePlusDays(today, offset).replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Turnover//Example calendar//EN", ...[
    ["reminder", calendarDate(4), "Rent due - 100 Demo Avenue"],
    ["new-lease", calendarDate(15), "New lease - 200 Demo Street"],
    ["arrears-review", calendarDate(-10), "Arrears review - 300 Demo Road"],
  ].flatMap(([uid, date, title]) => ["BEGIN:VEVENT", `UID:${uid}@turnover.example`, `DTSTAMP:${calendarDate(0)}T150000Z`, `DTSTART;VALUE=DATE:${date}`, `SUMMARY:${title}`, "END:VEVENT"]),
    "END:VCALENDAR"].join("\r\n");
}

function DraftForm({ initialAction, initialPropertyId, selected, today, onDraft }: {
  initialAction: CalendarAction; initialPropertyId?: string; selected: RentalEvent | null; today: string; onDraft: (draft: RentalDraft) => void;
}) {
  const properties = usePortfolio();
  const [action, setAction] = useState(selected?.action ?? initialAction);
  const [propertyId, setPropertyId] = useState(initialPropertyId ?? "");
  const [error, setError] = useState("");
  const property = properties.find((p) => p.id === propertyId);
  const eventDate = selected?.date ?? today;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (key: string) => String(fields.get(key) ?? "");
    const amount = (key: string) => Math.round(Number(fields.get(key)) * 100);
    const draft: DraftInput = {
      action, landlord: value("landlord"), tenant: value("tenant"), address: value("address"), city: value("city"),
      postal: value("postal"), eventDate: value("eventDate"), rentCents: amount("rent"),
      rentDay: Number(fields.get("rentDay") ?? 1), termEnd: value("termEnd"),
      periodStart: value("periodStart"), periodEnd: value("periodEnd"), paidCents: amount("paid"),
      deliveryDate: value("delivery"), terminationDate: value("termination"),
      confirmedArrears: fields.get("confirm") === "on",
    };
    try { onDraft(generateRentalDraft(draft, today)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Review the draft fields."); }
  }

  return <form className={panel} onSubmit={submit} aria-label="Prepare rental document">
    <h2 className="text-xl font-semibold">Prepare a draft</h2>
    {selected && <p className="text-slate-700">From {selected.title} on {selected.date}</p>}
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Document<select className={input} value={action} onChange={(event) => {
        setAction(event.target.value as CalendarAction); setError("");
      }}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      {properties.length > 0 && <label>Use a saved property<select className={input} value={propertyId} onChange={(event) => setPropertyId(event.target.value)}>
        <option value="">Enter an address</option>{properties.map((item) => <option key={item.id} value={item.id}>{item.address}</option>)}
      </select></label>}
    </div>
    <div key={property?.id ?? ""} className="grid gap-4 sm:grid-cols-2">
      <label>Landlord’s legal name<input name="landlord" className={input} maxLength={90} required /></label>
      <label>Tenant name(s)<input name="tenant" className={input} maxLength={90} required placeholder="Jane Example" /></label>
      <label>Street address and unit<input name="address" className={input} defaultValue={property?.address} maxLength={130} required /></label>
      <label>City in Ontario<input name="city" className={input} defaultValue={property?.city} maxLength={90} required /></label>
      <label>Postal code<input name="postal" className={input} maxLength={7} required /></label>
      <label>{action === "n4" ? "Rent charged for the overdue period" : "Rent amount"} (CAD)<input name="rent" type="number" min="0.01" max="100000" step="0.01" className={input} defaultValue={property ? property.monthlyRentCents / 100 : undefined} required /></label>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>{action === "new-lease" ? "Tenancy start date" : "Rent due date"}<input name="eventDate" className={input} type="date" defaultValue={eventDate} required /></label>
      {action === "new-lease" && <>
        <label>Fixed term end (optional)<input name="termEnd" className={input} type="date" /></label>
        <label>Rent due on day of month<input name="rentDay" className={input} type="number" min="1" max="28" defaultValue={1} required /></label>
      </>}
      {action === "n4" && <>
        <label>Overdue rent period starts<input name="periodStart" className={input} type="date" defaultValue={eventDate} required /></label>
        <label>Overdue rent period ends<input name="periodEnd" className={input} type="date" required /></label>
        <label>Rent received for the period (CAD)<input name="paid" className={input} type="number" min="0" max="100000" step="0.01" defaultValue={0} required /></label>
        <label>Planned hand-delivery date<input name="delivery" className={input} type="date" min={today} defaultValue={today} required /></label>
        <label>Proposed termination date<input name="termination" className={input} type="date" defaultValue={datePlusDays(today, 14)} required /></label>
      </>}
    </div>
    {action === "n4" && <div className="space-y-2 text-sm">
      <label className="block"><input name="confirm" type="checkbox" required /> I reviewed the rent ledger and confirmed the tenants are still in possession and rent is overdue.</label>
      <a href={noticeInstructions} className="underline" target="_blank" rel="noreferrer">Read the current Ontario N4 form and checklist for service and dates.</a>
    </div>}
    {action === "new-lease" && <p className="text-sm">Separate up to four tenant names with semicolons. For compound surnames, enter “Last name, First name.” Review all sections of the <a href={leaseSource} className="underline" target="_blank" rel="noreferrer">Ontario Standard Form of Lease</a>.</p>}
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <button className={button}>Generate draft</button>
  </form>;
}

export function DocumentsWorkspace({ today, voiceEvent, initialPropertyId }: {
  today: string; voiceEvent?: RentalEvent; initialPropertyId?: string;
}) {
  const [calendarUrl, setCalendarUrl] = useState("");
  const [events, setEvents] = useState<RentalEvent[] | null>(null);
  const [checked, setChecked] = useState("");
  const savedCalendar = useSyncExternalStore(subscribeCalendar, readCalendarText, () => "[]");
  const imported = useMemo(() => readCalendarEvents(savedCalendar), [savedCalendar]);
  const visibleEvents = events ?? (imported.length ? imported : null);
  const [selected, setSelected] = useState<RentalEvent | null>(voiceEvent ?? null);
  const [draft, setDraft] = useState<RentalDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");

  async function load(source: string | File, format: "link" | "ical", sample = false) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/calendar", { method: "POST",
        headers: { "Content-Type": format === "link" ? "application/json" : "text/calendar" },
        body: format === "link" ? JSON.stringify({ url: source }) : source });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error?.message ?? "The calendar could not be loaded.");
      setEvents(result.data.events);
      if (!sample) saveCalendarEvents(result.data.events, format === "link" && typeof source === "string" ? source.trim() : null);
      setChecked(sample ? "Example events" : format === "link"
        ? `Calendar checked ${new Date(result.data.checkedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Imported iCal export");
      setSelected(null); setDraft(null);
    } catch (e) { setError(e instanceof Error ? e.message : "The calendar could not be loaded."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <section className={panel}>
      <h2 className="text-xl font-semibold">Rental calendar</h2>
      <p>Connect a rental calendar with event titles such as “Rent due,” “New lease,” or “Arrears review.” Select an event to start its draft.</p>
      <form onSubmit={(event) => { event.preventDefault(); void load(calendarUrl, "link"); }}>
        <label>Google Calendar or Outlook iCal link<input type="password" autoComplete="off" value={calendarUrl} onChange={(event) => setCalendarUrl(event.target.value)}
          className={input} required maxLength={2000} /></label>
        <button className={`${button} mt-2`} disabled={busy}>{checked.startsWith("Calendar checked") ? "Refresh live calendar" : "Connect calendar"}</button>
      </form>
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-sm">Or import .ics<input className="mt-1 block max-w-full text-sm" type="file" accept=".ics,text/calendar" disabled={busy} onChange={(event) => {
          const file = event.target.files?.[0]; if (file) void load(file, "ical");
          event.target.value = "";
        }} /></label>
        <button type="button" disabled={busy} className="underline" onClick={() => void load(exampleCalendar(today), "ical", true)}>Try example calendar</button>
      </div>
      <div aria-live="polite">
        {busy ? <p>Reading calendar…</p> : checked && <p>{checked}</p>}
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </div>
      {visibleEvents && (visibleEvents.length ? <ul className="space-y-2">
        {visibleEvents.map((event) => <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
          <span><strong>{event.title}</strong> · {event.date}</span>
          <button type="button" className="underline" onClick={() => { setSelected(event); setDraft(null); }}>Use event</button>
        </li>)}
      </ul> : <p>No rental events were found within the calendar window.</p>)}
    </section>
    <DraftForm key={selected?.id ?? "manual"} initialAction="rent-reminder" initialPropertyId={initialPropertyId}
      selected={selected} today={today} onDraft={(next) => { setDraft(next); setDownloadError(""); }} />
    {draft && <section className={panel} aria-live="polite">
      <h2 className="text-xl font-semibold">{draft.title}</h2>
      <p className="font-semibold text-slate-700">Draft for review</p>
      {draft.sections.map((section) => <div key={section.heading}><h3 className="font-semibold">{section.heading}</h3>
        {section.lines.map((line) => <p key={line}>{line}</p>)}</div>)}
      <div className="flex flex-wrap gap-4">
        {draft.action === "new-lease" && <button type="button" className={button} disabled={downloading} onClick={async () => {
          setDownloading(true); setDownloadError("");
          try { await downloadOntarioLease(draft); }
          catch { setDownloadError("The official lease draft could not be prepared. Download the worksheet and open the Ontario form."); }
          finally { setDownloading(false); }
        }}>Download prefilled Ontario lease</button>}
        <button type="button" className={button} disabled={downloading} onClick={async () => {
          setDownloading(true); setDownloadError("");
          try { await downloadDraftPdf(draft); }
          catch { setDownloadError("The PDF could not be generated. Download the editable draft instead."); }
          finally { setDownloading(false); }
        }}>{downloading ? "Building PDF…" : draft.action === "new-lease" ? "Download lease worksheet" : "Download draft PDF"}</button>
        <button type="button" className="underline" onClick={() => downloadDraftText(draft)}>Download editable text</button>
        {draft.officialUrl && <a className="self-center underline" href={draft.officialUrl} target="_blank" rel="noreferrer">Open official Ontario form ↗</a>}
      </div>
      {downloadError && <p role="alert" className="text-red-800">{downloadError}</p>}
    </section>}
  </div>;
}
