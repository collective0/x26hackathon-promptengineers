import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createToolServer } from "../integrations/voiceos/connector.mjs";
import { portfolioSchema } from "../src/contracts/portfolio.ts";
import { areaIndex, lookupAreaQuality } from "../src/lib/area/quality.ts";
import { generateBudgetPlan } from "../src/lib/planning/budget-plan.ts";
import { amenityUpgradeEstimates } from "../src/lib/planning/amenity-upgrades.ts";
import { portfolioCatalogue } from "../src/lib/planning/portfolio.ts";
import { workspaceTools } from "../src/lib/voice/workspace-tools.ts";
import { answerPropertyQuestion } from "../src/lib/voice/property-question.ts";
import { datePlusDays, torontoDate } from "../src/lib/calendar/rental-calendar.ts";
import { propertyFromForm } from "../public/dashboard/crm-properties.js";

const observedAt = "2026-11-28T00:00:00.000Z";
const base = { observedAt, monthlyMaintenanceCents: 0, monthlyOtherCostCents: 0, upgrades: [] };
const huntley = { ...base, id: "6f0c1c55-2d0e-4b8f-9d63-0d2b8f4e7a01", address: "77 Huntley St.", city: "Toronto", bedrooms: 1,
  strategy: "buy-to-rent", subletPermission: false, monthlyRentCents: 181000, monthlyPaymentCents: 150000,
  amenities: ["dishwasher", "fresh-paint", "led-lighting"], condition: "average", area: { index: 88, source: "user", observedAt } };
const davisville = { ...base, id: "6f0c1c55-2d0e-4b8f-9d63-0d2b8f4e7a02", address: "141 Davisville Ave.", city: "Toronto", bedrooms: 2,
  strategy: "lease-to-sublet", subletPermission: false, monthlyRentCents: 252500, monthlyPaymentCents: 252500 };
const keele = { ...base, id: "6f0c1c55-2d0e-4b8f-9d63-0d2b8f4e7a03", address: "2788 Keele St.", city: "Toronto", bedrooms: 0,
  strategy: "lease-to-sublet", subletPermission: false, monthlyRentCents: 159800, monthlyPaymentCents: 159800 };
const portfolio = portfolioSchema.parse([huntley, davisville, keele]);
const ids = portfolio.map(({ id }) => id);

test("missing amenities become conservative, itemized upgrade estimates scaled by rent and area", () => {
  const estimates = amenityUpgradeEstimates(portfolio[0]);
  const keys = estimates.map((option) => option.amenity);
  assert.ok(keys.includes("in-suite-laundry") && keys.includes("smart-lock"));
  assert.ok(!keys.includes("dishwasher"), "present amenities are not suggested");
  assert.ok(!keys.includes("ev-charger"), "an EV charger needs recorded parking");
  const laundry = estimates.find((option) => option.amenity === "in-suite-laundry");
  // High-end cost plus 10% contingency, 3 days of lost rent and the low premium scaled by 0.8 + 0.4 * 0.88.
  assert.equal(laundry.costs.materialsCents + laundry.costs.laborCents, 480000);
  assert.equal(laundry.costs.contingencyCents, 48000);
  assert.equal(laundry.costs.lostRentCents, 18100);
  assert.equal(laundry.annualNetIncrease.lowCents, Math.round(181000 * 12 * 0.04 * 1.152));
  assert.equal(amenityUpgradeEstimates({ ...portfolio[0], amenities: undefined }).length, 0, "unrecorded amenities give no estimates");
  // A quote tagged with an amenity replaces the estimate for it.
  const quoted = { ...portfolio[0], upgrades: [{ id: "6f0c1c55-2d0e-4b8f-9d63-0d2b8f4e7a09", title: "Stacked washer-dryer quote", amenity: "in-suite-laundry",
    materialsCents: 200000, laborCents: 90000, otherCostCents: 0, monthlyBenefitCents: 9000 }] };
  assert.ok(!amenityUpgradeEstimates(quoted).some((option) => option.amenity === "in-suite-laundry"));
  // Leaseholders only get removable upgrades, and only with verified permission.
  const leased = { ...portfolio[1], amenities: [], subletPermission: true };
  assert.deepEqual(amenityUpgradeEstimates(leased).map((option) => option.amenity), ["furnished"]);
});

test("'I have $X left over' ranks the best upgrade, the property, labor, cash left and alternatives", () => {
  const plan = generateBudgetPlan({ budgetCents: 1000000, propertyIds: ids, objective: "highest-roi" }, portfolioCatalogue(portfolio));
  const [best] = plan.recommendations;
  assert.equal(best.propertyName, "77 Huntley St.");
  assert.equal(best.basis, "estimate");
  assert.equal(plan.unallocatedCents, plan.budgetCents - plan.totalCostCents);
  assert.ok(plan.alternatives.length >= 2);
  for (const item of plan.alternatives) {
    assert.ok(item.costs.totalCents <= plan.budgetCents);
    assert.ok(item.estimatedAnnualReturnPercent.low <= best.estimatedAnnualReturnPercent.low);
  }
  assert.ok(plan.limitations.some((text) => text.includes("permission")));
  const spoken = answerPropertyQuestion("I have $10,000 left over. Which upgrade on which property gives the best ROI?", portfolio).text;
  assert.match(spoken, /77 Huntley St\. Of your \$10,000 budget/);
  assert.match(spoken, /in labor/);
  assert.match(spoken, /Next best:/);
});

test("area quality index scores OpenStreetMap amenity counts and respects the lookup pace", async () => {
  assert.equal(areaIndex({ rapidTransit: 2, busStops: 25, groceries: 6, schools: 5, parks: 8, pharmacies: 6, cafes: 30 }), 100);
  // Counts observed near 2788 Keele St., Toronto, in November 2026.
  assert.equal(areaIndex({ rapidTransit: 0, busStops: 26, groceries: 3, schools: 5, parks: 4, pharmacies: 4, cafes: 3 }), 44);
  const queries = [];
  const fetcher = async (url, init) => {
    assert.match(init.headers["User-Agent"], /Turnover/);
    const query = url.searchParams.get("q");
    queries.push(query);
    const types = { "subway station": ["subway"], "bus stop": ["bus_stop", "bus_stop", "bus_stop"], supermarket: ["supermarket", "bank"],
      school: [], park: ["park"], pharmacy: ["pharmacy"], cafe: ["cafe", "restaurant"] }[query];
    return Response.json(types.map((type) => ({ type, lat: "43.67", lon: "-79.38" })));
  };
  const area = await lookupAreaQuality({ lat: 43.6716, lng: -79.3787 }, fetcher, 0);
  assert.equal(queries.length, 7);
  assert.deepEqual(area.counts, { rapidTransit: 1, busStops: 3, groceries: 1, schools: 0, parks: 1, pharmacies: 1, cafes: 2 });
  assert.equal(area.source, "openstreetmap");
  assert.equal(area.index, areaIndex(area.counts));
});

test("CRM edits keep amenities and area scores, and drop a map score when the address changes", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ address: "77 Huntley St.", city: "Toronto", bedrooms: "1", rent: "1810", amenitiesRecorded: "1", condition: "dated", areaIndex: "88" })) form.set(key, value);
  form.append("amenity", "dishwasher"); form.append("amenity", "parking"); form.append("amenity", "not-real");
  const mapped = { ...portfolio[0], area: { index: 88, source: "openstreetmap", observedAt } };
  const saved = propertyFromForm(form, mapped, undefined);
  assert.deepEqual(saved.amenities, ["dishwasher", "parking"]);
  assert.equal(saved.condition, "dated");
  assert.equal(saved.area, mapped.area);
  form.set("address", "79 Huntley St.");
  assert.equal(propertyFromForm(form, mapped, undefined).area, undefined);
  const legacy = new FormData();
  for (const [key, value] of Object.entries({ address: "77 Huntley St.", city: "Toronto", bedrooms: "1", rent: "1810" })) legacy.set(key, value);
  assert.deepEqual(propertyFromForm(legacy, mapped, undefined).amenities, mapped.amenities, "older forms keep recorded amenities");
  portfolioSchema.parse([saved]);
});

async function connect(workspace) {
  const server = createToolServer("https://turnover.example", workspaceTools("https://turnover.example", workspace));
  const client = new Client({ name: "voiceos-test", version: "0.1.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return { client, close: async () => { await client.close(); await server.close(); } };
}
const read = (result) => {
  assert.notEqual(result.isError, true, result.content?.[0]?.text);
  const body = JSON.parse(result.content[0].text);
  const blocks = body._voiceos_glance.blocks;
  assert.equal(blocks.length, 1);
  const [widget] = blocks;
  assert.equal(widget.type, "widget");
  assert.ok(widget.height >= 60 && widget.height <= 420);
  assert.ok(widget.label.length >= 1 && widget.label.length <= 60);
  assert.ok(JSON.stringify(widget.data).length <= 16384);
  // The sandbox has no network, so the widget must not load external assets.
  assert.ok(widget.html.length <= 300000 && !/<(?:link|img|script|iframe)\b[^>]*\b(?:src|href)=/i.test(widget.html));
  return { body, widget };
};

test("VoiceOS tools answer from the paired workspace with visible widgets", async (context) => {
  const today = torontoDate();
  const workspace = { portfolio, voiceKeyHash: "0".repeat(64), updatedAt: observedAt, calendar: { events: [
    { id: "1", title: "Rent due 77 Huntley St.", date: datePlusDays(today, 5), action: "rent-reminder" },
    { id: "2", title: "Unpaid rent 77 Huntley St.", date: datePlusDays(today, -10), action: "n4" },
  ] } };
  context.mock.property(process, "env", { ...process.env, REPLIERS_API_KEY: "" });
  // Statistics Canada unit codes: 1 studio, 2 one-bedroom, 3 two-bedroom.
  const rents = { 1: 180000, 2: 200000, 3: 209000 };
  context.mock.method(globalThis, "fetch", async (url, init) => {
    assert.match(String(url), /statcan\.gc\.ca/);
    const [{ coordinate }] = JSON.parse(init.body);
    return Response.json([{ status: "SUCCESS", object: { vectorDataPoint: [{ refPer: "2026-04-01", value: rents[Number(coordinate.split(".")[1])] / 100, releaseTime: "2026-09-09T08:30" }] } }]);
  });
  const { client, close } = await connect(workspace);
  try {
    const listed = read(await client.callTool({ name: "list_properties", arguments: {} }));
    assert.equal(listed.body.properties.length, 3);
    assert.deepEqual(listed.body.properties[0].amenities, huntley.amenities);
    assert.equal(listed.body.properties[0].area.index, 88);
    assert.equal(listed.widget.data.rows.length, 3);

    const plan = read(await client.callTool({ name: "plan_improvements", arguments: { budgetCad: 10000 } }));
    assert.match(plan.widget.data.title, /at 77 Huntley St\./);
    assert.deepEqual(plan.widget.data.metrics.map((item) => item.label), ["Annual ROI", "Total cost", "Labor", "Cash left"]);
    assert.ok(plan.widget.data.rows.length >= 2);
    assert.ok(plan.body.alternatives.length >= 2);

    const rentals = read(await client.callTool({ name: "find_rentals", arguments: { strategy: "lease-to-sublet", bedrooms: 2 } }));
    assert.equal(rentals.body.benchmark.monthlyCents, 209000);
    assert.equal(rentals.body.savedLeads.length, 2);
    const studio = rentals.body.savedLeads.find((lead) => lead.address === "2788 Keele St.");
    assert.equal(studio.marketRentCents, 180000, "each lead uses the benchmark for its own size");
    assert.equal(studio.monthlyMaintenanceCents, 9000);
    assert.equal(studio.monthlySpreadCents, 180000 - 159800 - 9000);
    assert.equal(studio.subletPermission, "unverified");
    assert.equal(rentals.widget.data.rows[0].title, "2788 Keele St.");
    assert.equal(rentals.widget.data.metrics[0].label, "2-bedroom market rent");

    const events = read(await client.callTool({ name: "list_calendar_events", arguments: {} }));
    assert.equal(events.body.events.length, 2);

    const reminder = read(await client.callTool({ name: "prepare_rental_document", arguments: {
      action: "rent-reminder", propertyId: huntley.id, landlord: "Sam Owner", tenant: "Riley Tenant", postal: "M4Y 2K7" } }));
    assert.match(reminder.body.draft.sections[0].lines[1], /CAD \$1,810\.00/);
    assert.ok(reminder.widget.data.rows.length > 0);

    const incomplete = read(await client.callTool({ name: "prepare_rental_document", arguments: { action: "n4", propertyId: huntley.id } }));
    assert.equal(incomplete.body.draft, null);
    assert.ok(incomplete.body.missing.includes("confirmedArrears"));

    const n4 = read(await client.callTool({ name: "prepare_rental_document", arguments: {
      action: "n4", propertyId: huntley.id, landlord: "Sam Owner", tenant: "Riley Tenant", postal: "M4Y 2K7",
      periodStart: datePlusDays(today, -10), periodEnd: datePlusDays(today, 20), paidCad: 500, deliveryDate: today, confirmedArrears: true } }));
    assert.equal(n4.body.draft.fields.terminationDate, datePlusDays(today, 14));
    assert.ok(n4.body.draft.sections[1].lines.includes("Rent owing  CAD $1,310.00"));
  } finally { await close(); }
});
