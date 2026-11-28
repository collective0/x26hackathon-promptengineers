import assert from "node:assert/strict";
import test from "node:test";
import { generateRentalDraft } from "../src/lib/calendar/drafts.ts";
import { parseRentalCalendar, validateCalendarUrl } from "../src/lib/calendar/rental-calendar.ts";
import { POST as voice } from "../src/app/api/voice/route.ts";
import { findRentalMarket } from "../src/lib/discovery/rentals.ts";

const today = "2026-11-28";
const property = {
  id: "c55dd4af-71fe-4079-8730-fff73517dc6b", address: "180 Example Street", city: "London", bedrooms: 2,
  strategy: "buy-to-rent", subletPermission: false, monthlyRentCents: 190000, monthlyMaintenanceCents: 10000,
  monthlyOtherCostCents: 20000, monthlyPaymentCents: 100000, observedAt: "2026-11-28T12:00:00Z",
  upgrades: [{ id: "79b5978c-f8d6-42f6-8630-5366ef0d96fb", title: "Door sealing",
    materialsCents: 18000, laborCents: 42000, otherCostCents: 4000, monthlyBenefitCents: 3200 }],
};

test("the same voice request uses the saved addresses, labor and budget without leaking figures in the plan URL", async () => {
  const request = new Request("http://localhost/api/voice", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Best upgrade ROI at 180 Example St for $1,000?", portfolio: [property] }) });
  const response = await voice(request);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.match(data.text, /Door sealing at 180 Example Street/);
  assert.match(data.text, /\$420 in labor/);
  assert.match(data.text, /keep \$360/);
  assert.match(data.text, /60% estimated annual ROI/);
  assert.match(data.dashboardPath, /^\/dashboard\/portfolio\?/);
  assert.doesNotMatch(data.dashboardPath, /Example|42000|180/);
});

test("discovery uses the newest official quarterly data and identifies live source links", async (context) => {
  context.mock.property(process, "env", { ...process.env, REPLIERS_API_KEY: "" });
  context.mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(url, /^https:\/\/www150\.statcan\.gc\.ca\//);
    assert.equal(JSON.parse(init.body)[0].coordinate, "21.3.1.0.0.0.0.0.0.0");
    return Response.json([{ status: "SUCCESS", object: { vectorDataPoint: [
      { refPer: "2026-01-01", value: 1930 }, { refPer: "2026-04-01", value: 1920, releaseTime: "2026-09-09T08:30" },
    ] } }]);
  });
  const result = await findRentalMarket({ city: "London" });
  assert.equal(result.benchmark.monthlyCents, 192000);
  assert.equal(result.benchmark.quarter, "Q2 2026");
  assert.equal(result.monthlyMaintenanceCents, 9600);
  assert.equal(result.listingStatus, "source-links");
  assert.match(result.links.sale, /^https:\/\/www\.realtor\.ca\/on\/london\//);
});

test("calendar import expands recurring rent and supports reviewed drafts without treating an upcoming payment as arrears", () => {
  const item = (uid, date, title, rule = "") => ["BEGIN:VEVENT", `UID:${uid}`, "DTSTAMP:20261001T000000Z",
    `DTSTART;VALUE=DATE:${date}`, `SUMMARY:${title}`, ...(rule ? [rule] : []), "END:VEVENT"];
  const calendar = ["BEGIN:VCALENDAR", "VERSION:2.0",
    ...item("due", "20261001", "Rent due", "RRULE:FREQ=MONTHLY;COUNT=5"),
    ...item("lease", "20261201", "New lease"),
    ...item("other", "20261201", "Doctor appointment"), "END:VCALENDAR"].join("\r\n");
  const events = parseRentalCalendar(calendar, today);
  assert.ok(events.some((event) => event.date === "2027-01-01" && event.action === "rent-reminder"));
  assert.ok(events.some((event) => event.date === "2026-12-01" && event.action === "new-lease"));
  assert.equal(events.some((event) => event.title === "Doctor appointment"), false);
  const facts = {
    landlord: "Demo Landlord", tenant: "Jane Example", address: property.address, city: "London", postal: "N6A 1A1",
    eventDate: "2026-12-01", rentCents: 190000, termEnd: "", rentDay: 1,
    periodStart: "2026-11-01", periodEnd: "2026-11-30", paidCents: 100000, deliveryDate: today, terminationDate: "2026-12-05",
    confirmedArrears: true,
  };
  assert.match(generateRentalDraft({ ...facts, action: "rent-reminder" }, today).sections[0].lines[1], /2026-12-01/);
  assert.equal(generateRentalDraft({ ...facts, action: "new-lease" }, today).officialUrl.includes("047-2229"), true);
  assert.throws(() => generateRentalDraft({ ...facts, action: "n4" }, today), /overdue balance/);
  assert.throws(() => generateRentalDraft({ ...facts, action: "n4", eventDate: "2026-11-01", terminationDate: "2026-12-04" }, today), /seven/);
  assert.match(JSON.stringify(generateRentalDraft({ ...facts, action: "n4", eventDate: "2026-11-01" }, today).sections), /Rent owing  CAD \$900\.00/);
});

test("calendar subscription keeps outbound requests on approved calendar routes", () => {
  assert.equal(validateCalendarUrl("https://calendar.google.com/calendar/ical/test%40example.test/private-deadbeef/basic.ics").hostname, "calendar.google.com");
  assert.equal(validateCalendarUrl("https://outlook.office365.com/owa/calendar/some-calendar/one/calendar.ics").hostname, "outlook.office365.com");
  for (const url of ["http://127.0.0.1/cal.ics", "https://calendar.google.com@evil.example/calendar/ical/x/public/basic.ics", "https://calendar.google.com/calendar/../anything"]) {
    assert.throws(() => validateCalendarUrl(url));
  }
});
