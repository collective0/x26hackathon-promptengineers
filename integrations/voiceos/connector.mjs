import manifest from "./voiceos.integration.json" with { type: "json" };
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { turnoverWidget } from "./result-widget.mjs";

const range = z.object({ lowCents: z.number().finite(), highCents: z.number().finite() });
const property = z.object({ id: z.string(), name: z.string(), estimatedMonthlyRent: range, estimatedMonthlyCashFlow: range }).passthrough();
const propertiesData = z.object({ properties: z.array(property), currency: z.literal("CAD"), dataMode: z.literal("sample") }).passthrough();
const planData = z.object({
  currency: z.literal("CAD"), dataMode: z.literal("sample"), budgetCents: z.number().int(), totalCostCents: z.number().int(), unallocatedCents: z.number().int(),
  objective: z.enum(["annual-income", "highest-roi"]),
  estimatedAnnualNetIncomeIncrease: range,
  estimatedAnnualReturnPercent: z.object({ low: z.number().finite(), high: z.number().finite() }).nullable(),
  recommendations: z.array(z.object({ title: z.string(), propertyId: z.string(), propertyName: z.string(), costs: z.object({ totalCents: z.number().int() }).passthrough() }).passthrough()),
}).passthrough();
const marketData = z.object({
  query: z.object({ city: z.string(), bedrooms: z.number(), housing: z.string(), strategy: z.string(), maintenancePct: z.number() }),
  benchmark: z.object({ monthlyCents: z.number(), quarter: z.string(), source: z.url() }).passthrough().nullable(),
  monthlyMaintenanceCents: z.number().nullable(),
  listings: z.array(z.object({ address: z.string(), askingCents: z.number(), kind: z.enum(["sale", "lease"]) }).passthrough()),
  listingStatus: z.enum(["live", "source-links", "unavailable"]),
}).passthrough();
const money = (cents) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 2 }).format(cents / 100);
const textResult = (value, blocks) => ({ content: [{ type: "text", text: JSON.stringify({ ...value, _voiceos_glance: { blocks } }) }] });

export function validateBaseUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Set TURNOVER_BASE_URL to a local Turnover address such as http://127.0.0.1:3000. This demo allows only local HTTP URLs.");
  }
  return url.origin;
}

export async function createTurnoverServer(baseUrl) {
  const base = validateBaseUrl(baseUrl);
  async function api(path, schema, payload) {
    let response;
    try {
      response = await fetch(new URL(path, base), {
        ...(payload ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
        redirect: "error", signal: AbortSignal.timeout(10000),
      });
    } catch { throw new Error(`Turnover is unavailable at ${base}. Start the web app and check the Local Turnover URL setting.`); }
    let body;
    try { body = await response.json(); } catch { throw new Error("Turnover returned a non-JSON response. Check that the configured URL points to the Turnover app."); }
    if (!response.ok || !body?.ok) {
      if (response.status === 400 && typeof body?.error?.message === "string") throw new Error(body.error.message);
      throw new Error("The Turnover API could not complete the request. No estimate was returned.");
    }
    const checked = schema.safeParse(body.data);
    if (!checked.success) throw new Error("The Turnover API response does not match this sample connector. Reload compatible app and connector versions.");
    return checked.data;
  }
  return createToolServer(base, {
    listProperties: () => api("/api/properties", propertiesData),
    planImprovements: (request) => api("/api/budget-plan", planData, request),
    findRentals: (request) => api("/api/discovery", marketData, request),
  });
}

/** @typedef {ReturnType<typeof import("../../src/lib/voice/workspace-tools.ts").workspaceTools>} WorkspaceTools */
/** @param {string} base @param {{ listProperties: Function, planImprovements: Function, findRentals: Function,
 * calendarEvents?: WorkspaceTools["calendarEvents"], prepareDocument?: WorkspaceTools["prepareDocument"] }} handlers */
export function createToolServer(base, handlers) {
  const { listProperties, planImprovements, findRentals, calendarEvents, prepareDocument } = handlers;
  const server = new McpServer({ name: "turnover", version: manifest.version });
  const linked = Boolean(calendarEvents && prepareDocument);
  const safeHandler = (handler) => async (args) => {
    try { return await handler(args); }
    catch (error) { return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "The request failed. Please retry." }] }; }
  };
  const definition = (name) => manifest.tools.find((tool) => tool.name === name);
  server.registerTool("list_properties", {
    title: linked ? "List saved CRM properties" : definition("list_properties").title,
    description: linked ? "Get this Turnover workspace's saved properties, including IDs, monthly rent, maintenance, expenses, cash flow and quote counts. Use this to match a property the user names." : definition("list_properties").description,
    inputSchema: z.object({}).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, safeHandler(async () => {
    const data = await listProperties();
    const notice = linked ? "Figures from your saved CRM entries." : "Fictional sample data, not live property listings.";
    const rows = data.properties.slice(0, 6).map((item) => ({ title: item.name.slice(0, 60),
      subtitle: linked ? item.location : `ID: ${item.id}`.slice(0, 72), trailing: `${money(item.estimatedMonthlyRent.lowCents)}/mo` }));
    return textResult({ ...data, notice }, [
      { type: "header", title: linked ? "Turnover portfolio" : "Turnover sample portfolio", trailing: linked ? "Saved figures" : "Fictional data" },
      { type: "list", rows: rows.length ? rows : [{ title: "Add a property in Turnover" }] },
    ]);
  }));
  server.registerTool("plan_improvements", {
    title: definition("plan_improvements").title,
    description: linked ? "Compare upgrades from this workspace's saved quotes using a CAD budget. Omit IDs to compare all properties. Use highest-roi for return per dollar and annual-income for total annual gain. State the property, upgrade, labor, total, annual ROI and unspent cash." : definition("plan_improvements").description,
    inputSchema: z.object({
      budgetCad: z.number().min(0.01).max(1000000).refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use at most two decimal places.").describe(definition("plan_improvements").inputSchema.properties.budgetCad.description),
      propertyIds: z.array(z.string()).min(1).max(20).optional().describe(linked ? "Property IDs from list_properties. Omit to compare all saved properties." : definition("plan_improvements").inputSchema.properties.propertyIds.description),
      objective: z.enum(["highest-roi", "annual-income"]).optional().describe(definition("plan_improvements").inputSchema.properties.objective.description),
    }).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, safeHandler(async ({ budgetCad, propertyIds, objective = "highest-roi" }) => {
    const ids = propertyIds ?? (await listProperties()).properties.map((item) => item.id);
    const request = { budgetCents: Math.round(budgetCad * 100), propertyIds: ids, objective };
    const plan = await planImprovements(request);
    const dashboard = new URL(linked ? "/dashboard/portfolio" : "/dashboard", base);
    dashboard.searchParams.set("budgetCents", String(request.budgetCents));
    dashboard.searchParams.set("propertyIds", ids.join(","));
    dashboard.searchParams.set("objective", plan.objective);
    const primaryStat = plan.objective === "highest-roi"
      ? { label: "Est. annual return", value: plan.estimatedAnnualReturnPercent ? `${plan.estimatedAnnualReturnPercent.low}–${plan.estimatedAnnualReturnPercent.high}%` : "N/A" }
      : { label: "Annual gain, low est.", value: money(plan.estimatedAnnualNetIncomeIncrease.lowCents) };
    if (linked) {
      const laborCents = plan.recommendations.reduce((sum, item) => sum + item.costs.laborCents, 0);
      const first = plan.recommendations[0];
      return textResult({ ...plan, laborCents, dashboardUrl: dashboard.href }, [
        turnoverWidget({
          title: first?.title ?? "No eligible upgrade fits",
          source: "Turnover · Saved upgrade quotes",
          detail: first ? `${first.propertyName} · ${money(plan.totalCostCents)} allocated` : "Your budget is still available.",
          metrics: [primaryStat, { label: "Labor", value: money(laborCents) }, { label: "Cash left", value: money(plan.unallocatedCents) }],
          url: dashboard.href, linkLabel: "Open itemized plan",
        }),
      ]);
    }
    return textResult({ ...plan, dashboardUrl: dashboard.href, notice: "Fictional, read-only estimate. Open dashboardUrl to view this plan." }, [
      { type: "header", title: "Turnover improvement plan", trailing: "Sample estimate" },
      { type: "stats", items: [primaryStat, { label: "Allocated", value: money(plan.totalCostCents) }, { label: "Remaining", value: money(plan.unallocatedCents) }] },
      { type: "list", rows: plan.recommendations.length ? plan.recommendations.slice(0, 6).map((item) => ({ title: item.title.slice(0, 60), subtitle: item.propertyName.slice(0, 72), trailing: money(item.costs.totalCents) })) : [{ title: "No eligible upgrade fits", subtitle: "Budget remains unallocated" }] },
    ]);
  }));
  const rentalTool = definition("find_rentals");
  const city = z.enum(rentalTool.inputSchema.properties.city.enum).describe(rentalTool.inputSchema.properties.city.description);
  server.registerTool("find_rentals", {
    title: rentalTool.title, description: linked
      ? `${rentalTool.description} When the user asks nearby, omit city for a single saved city or give the relevant propertyId from list_properties.`
      : rentalTool.description,
    inputSchema: z.object({
      city: linked ? city.optional() : city,
      ...(linked ? { propertyId: z.uuid().optional().describe("Saved property to use as the search location.") } : {}),
      bedrooms: z.number().int().min(0).max(3).optional(),
      housing: z.enum(["apartment", "house"]).optional(),
      strategy: z.enum(["both", "buy-to-rent", "lease-to-sublet"]).optional(),
      maintenancePct: z.number().min(0).max(100).optional(),
    }).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  }, safeHandler(async (query) => {
    const result = await findRentals(query);
    const dashboard = new URL("/dashboard/discover", base);
    for (const [key, value] of Object.entries(result.query)) dashboard.searchParams.set(key, String(value));
    const rows = result.listings.map(({ address, askingCents, kind }) => ({
      title: address.slice(0, 60), subtitle: kind === "sale" ? "For sale" : "Monthly head lease",
      trailing: money(askingCents),
    })).slice(0, 5);
    if (linked) return textResult({ ...result, dashboardUrl: dashboard.href }, [
      turnoverWidget({ title: `${result.query.city} rental market`, source: result.benchmark?.quarter ?? "Turnover rental search",
        detail: rows[0] ? `${rows[0].title} · ${rows[0].trailing}` : "Open the market report for current sale and lease search links.",
        metrics: [
          { label: "Asking rent / mo", value: result.benchmark ? money(result.benchmark.monthlyCents) : "Unavailable" },
          { label: "Maintenance / mo", value: result.monthlyMaintenanceCents === null ? "Unavailable" : money(result.monthlyMaintenanceCents) },
        ],
        url: dashboard.href, linkLabel: "Open rental search",
      }),
    ]);
    return textResult({ ...result, dashboardUrl: dashboard.href }, [
      { type: "header", title: `${result.query.city} rental market`, trailing: result.benchmark?.quarter ?? "Rent data unavailable" },
      { type: "stats", items: [
        { label: "Asking rent / mo", value: result.benchmark ? money(result.benchmark.monthlyCents) : "Unavailable" },
        { label: "Maintenance / mo", value: result.monthlyMaintenanceCents === null ? "Unavailable" : money(result.monthlyMaintenanceCents) },
      ] },
      { type: "list", rows: rows.length ? rows : [{ title: "Open the results for current listing searches" }] },
    ]);
  }));
  if (calendarEvents && prepareDocument) {
    const action = z.enum(["rent-reminder", "new-lease", "n4"]);
    const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
    server.registerTool("list_calendar_events", {
      title: "List rental calendar events",
      description: "Look up rent due dates, upcoming new leases and recorded overdue-rent events. Use before drafting unless you already know the event ID. Mention when the result uses the last import because the live feed is unavailable.",
      inputSchema: z.object({ action: action.optional(), withinDays: z.number().int().min(1).max(90).optional() }).strict(),
      annotations: readOnly,
    }, safeHandler(async (query) => {
      const result = await calendarEvents(query);
      return textResult(result, [
        { type: "header", title: "Turnover rental calendar", trailing: result.calendarStatus === "live" ? "Live calendar" : "Imported events" },
        { type: "list", rows: result.events.length ? result.events.slice(0, 6).map((event) => ({
          title: event.title.slice(0, 60), subtitle: event.date,
        })) : [{ title: "No matching rental events" }] },
      ]);
    }));
    server.registerTool("prepare_rental_document", {
      title: "Prepare a rental document",
      description: "Prepare a rent reminder, Ontario standard lease draft, or N4 review worksheet using a saved property and calendar event. Find IDs with list_calendar_events and list_properties. Ask for missing identity fields to draft a reminder or lease, or open the prefilled review in Turnover. N4 requires human ledger review in Turnover. These tools generate review material only.",
      inputSchema: z.object({
        action: action.optional(), eventId: z.string().max(70).optional(), propertyId: z.uuid().optional(),
        landlord: z.string().min(1).max(90).optional(), tenant: z.string().min(1).max(90).optional(),
        postal: z.string().max(7).optional(), rentDay: z.number().int().min(1).max(28).optional(), termEnd: z.iso.date().optional(),
      }).strict(),
      annotations: readOnly,
    }, safeHandler(async (query) => {
      const result = await prepareDocument(query);
      return textResult(result, [
        turnoverWidget({ title: result.title, source: "Turnover · Draft for review",
          detail: `${result.property} · ${result.event.date}. ${result.nextStep}`,
          metrics: [{ label: "Recorded rent", value: money(result.rentCents) }],
          url: result.dashboardUrl, linkLabel: "Open draft in Turnover",
        }),
      ]);
    }));
  }
  return server;
}
