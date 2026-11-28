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
    description: linked ? "Get this Turnover workspace's saved properties, including IDs, monthly rent, maintenance, expenses, cash flow, quote counts, current amenities, condition and area quality index (0-100, from nearby OpenStreetMap transit, groceries, schools, parks, pharmacies and cafés). Use this to match a property the user names." : definition("list_properties").description,
    inputSchema: z.object({}).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, safeHandler(async () => {
    const data = await listProperties();
    if (linked) {
      const totalRent = data.properties.reduce((sum, item) => sum + item.estimatedMonthlyRent.lowCents, 0);
      const totalFlow = data.properties.reduce((sum, item) => sum + item.estimatedMonthlyCashFlow.lowCents, 0);
      const scored = data.properties.filter((item) => typeof item.area?.index === "number").length;
      return textResult({ ...data, dashboardUrl: new URL("/dashboard", base).href }, [turnoverWidget({
        title: data.properties.length ? `${data.properties.length} saved ${data.properties.length === 1 ? "property" : "properties"}` : "No saved properties yet",
        source: "Turnover · Your CRM",
        detail: data.properties.length ? "" : "Add a property in Turnover to use it here.",
        metrics: data.properties.length ? [
          { label: "Monthly rent", value: money(totalRent) },
          { label: "Monthly cash flow", value: money(totalFlow), tone: totalFlow < 0 ? "bad" : totalFlow > 0 ? "good" : undefined },
          { label: "Area scores", value: `${scored} of ${data.properties.length}` },
        ] : [],
        rows: data.properties.map((item) => ({
          title: item.name,
          subtitle: [item.city, item.bedrooms === 0 ? "Studio" : `${item.bedrooms} bd`, item.strategy === "lease-to-sublet" ? `Sublet ${item.subletPermission}` : "Owned",
            typeof item.area?.index === "number" ? `Area ${item.area.index}/100` : null].filter(Boolean).join(" · "),
          trailing: `${money(item.estimatedMonthlyRent.lowCents)}/mo`,
        })),
        note: data.properties.length > 6 ? `Showing 6 of ${data.properties.length}. Every property is in the spoken answer.` : "",
        url: new URL("/dashboard", base).href, linkLabel: "Open CRM",
      })]);
    }
    const notice = "Fictional sample data, not live property listings.";
    const rows = data.properties.slice(0, 6).map((item) => ({ title: item.name.slice(0, 60),
      subtitle: linked ? item.location : `ID: ${item.id}`.slice(0, 72), trailing: `${money(item.estimatedMonthlyRent.lowCents)}/mo` }));
    return textResult({ ...data, notice }, [
      { type: "header", title: linked ? "Turnover portfolio" : "Turnover sample portfolio", trailing: linked ? "Saved figures" : "Fictional data" },
      { type: "list", rows: rows.length ? rows : [{ title: "Add a property in Turnover" }] },
    ]);
  }));
  server.registerTool("plan_improvements", {
    title: definition("plan_improvements").title,
    description: linked ? "Answer 'I have $X left over, which upgrade on which property gives the best ROI?'. Compares the user's saved quotes and Turnover's estimates for amenities each saved property lacks, scaled to its rent, bedrooms, condition and area quality index. Omit IDs to compare all properties. Use highest-roi for return per dollar and annual-income for total annual gain. State the property, upgrade, total cost, labor, annual ROI, cash left and whether it is a quote or an estimate, then mention the top alternatives." : definition("plan_improvements").description,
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
      const basis = (item) => item.basis === "estimate" ? "Estimate" : "Your quote";
      const roi = (item) => `${item.estimatedAnnualReturnPercent.low}%/yr`;
      return textResult({ ...plan, laborCents, dashboardUrl: dashboard.href }, [
        turnoverWidget({
          title: first ? `${first.title} at ${first.propertyName}` : "No eligible upgrade fits",
          source: `Turnover · Best ${plan.objective === "highest-roi" ? "ROI" : "annual gain"} for ${money(plan.budgetCents)}`,
          detail: first ? first.rationale : plan.limitations.at(-1) ?? "Your budget is still available.",
          metrics: first ? [
            { label: "Annual ROI", value: roi(first), tone: "good" },
            { label: "Total cost", value: money(plan.totalCostCents) },
            { label: "Labor", value: money(laborCents) },
            { label: "Cash left", value: money(plan.unallocatedCents) },
          ] : [{ label: "Cash left", value: money(plan.unallocatedCents) }],
          rows: (plan.alternatives ?? []).map((item) => ({
            title: `${item.title} · ${item.propertyName}`,
            subtitle: `${money(item.costs.totalCents)} incl. ${money(item.costs.laborCents)} labor · ${basis(item)}`,
            trailing: roi(item),
          })),
          note: first?.basis === "estimate" ? "Estimated from typical Ontario costs, this unit's rent and its area score. Get a quote before committing." : "",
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
      ? `${rentalTool.description} savedLeads compares each saved property or lead in that city with the asking rent for its own size: marketRentCents is the rent the user could charge, monthlyPaymentCents the head lease or mortgage, monthlyMaintenanceCents the maintenance, and monthlySpreadCents what is left each month. Read the best leads aloud with those figures. For sublet leads, say whether permission is verified. When the user asks nearby, omit city for a single saved city or give the relevant propertyId from list_properties.`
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
    if (linked) {
      const leads = result.savedLeads ?? [];
      const beds = result.query.bedrooms === 0 ? "studio" : `${result.query.bedrooms}${result.query.bedrooms === 3 ? "+" : ""}-bedroom`;
      const leadRows = leads.map((lead) => ({
        title: lead.address,
        subtitle: [lead.bedrooms === 0 ? "Studio" : `${lead.bedrooms} bd`, `pays ${money(lead.monthlyPaymentCents)}`,
          lead.monthlyMaintenanceCents === null ? null : `maint. ${money(lead.monthlyMaintenanceCents)}`,
          lead.strategy === "lease-to-sublet" ? `permission ${lead.subletPermission}` : null].filter(Boolean).join(" · "),
        trailing: lead.monthlySpreadCents === null ? "No benchmark" : `${lead.monthlySpreadCents >= 0 ? "+" : "−"}${money(Math.abs(lead.monthlySpreadCents))}/mo`,
        tone: lead.monthlySpreadCents === null ? undefined : lead.monthlySpreadCents >= 0 ? "good" : "bad",
      }));
      return textResult({ ...result, dashboardUrl: dashboard.href }, [
        turnoverWidget({ title: leads.length ? `${result.query.city} ${result.query.strategy === "buy-to-rent" ? "purchase" : result.query.strategy === "lease-to-sublet" ? "sublet" : "rental"} leads by monthly spread` : `${result.query.city} ${beds} rentals`,
          source: result.benchmark ? `Statistics Canada asking rent · ${result.benchmark.quarter}` : "Turnover rental search",
          detail: leads.length ? `${leads.length} saved ${leads.length === 1 ? "lead" : "leads"}. Spread = rent you could charge for each unit's size, less what you pay and maintenance.`
            : rows[0] ? `${rows[0].title} · ${rows[0].trailing}` : "Add leads in Turnover, or open the search links for current listings.",
          metrics: [
            { label: `${beds[0].toUpperCase()}${beds.slice(1)} market rent`, value: result.benchmark ? money(result.benchmark.monthlyCents) : "Unavailable" },
            { label: `Maintenance (${result.query.maintenancePct}%)`, value: result.monthlyMaintenanceCents === null ? "Unavailable" : money(result.monthlyMaintenanceCents) },
          ],
          rows: leadRows.length ? leadRows : rows,
          note: result.listingStatus === "live" ? "" : "Live listing feed not connected; spreads use your saved leads.",
          url: dashboard.href, linkLabel: "Open rental search",
        }),
      ]);
    }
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
    const fieldNames = { landlord: "landlord name", tenant: "tenant names", postal: "postal code", rentDay: "rent due day",
      periodStart: "rent period start", periodEnd: "rent period end", paidCad: "amount paid", deliveryDate: "hand-delivery date",
      confirmedArrears: "landlord's confirmation of the overdue balance" };
    const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
    server.registerTool("list_calendar_events", {
      title: "List rental calendar events",
      description: "Look up rent due dates, upcoming new leases and recorded overdue-rent events. Use before drafting unless you already know the event ID. Mention when the result uses the last import because the live feed is unavailable.",
      inputSchema: z.object({ action: action.optional(), withinDays: z.number().int().min(1).max(90).optional() }).strict(),
      annotations: readOnly,
    }, safeHandler(async (query) => {
      const result = await calendarEvents(query);
      const kinds = { "rent-reminder": "Rent due", "new-lease": "New lease", n4: "Overdue rent" };
      return textResult(result, [turnoverWidget({
        title: result.events.length ? `${result.events.length} rental ${result.events.length === 1 ? "event" : "events"}` : "No matching rental events",
        source: `Turnover · ${result.calendarStatus === "live" ? "Live calendar" : result.calendarStatus === "imported" ? "Imported calendar" : "Last import (feed unavailable)"}`,
        detail: result.events.length ? "Say which one to draft: a rent reminder, a lease, or an N4 worksheet." : "Import a rental calendar in Turnover Documents.",
        rows: result.events.map((event) => ({ title: event.title, subtitle: kinds[event.action], trailing: event.date, tone: event.action === "n4" ? "bad" : undefined })),
        url: result.dashboardUrl, linkLabel: "Open documents",
      })]);
    }));
    server.registerTool("prepare_rental_document", {
      title: "Prepare a rental document",
      description: "Prepare a rent reminder, Ontario standard lease draft, or N4 review worksheet using a saved property and calendar event. Find IDs with list_calendar_events and list_properties. Ask for the fields listed in missing (landlord, tenant, postal code; rentDay for a lease) and call again to get the full draft. For an N4 eviction notice worksheet, ask for the unpaid rent period, the amount already paid and the hand-delivery date, read the owing amount back, and set confirmedArrears only after the landlord confirms it from their ledger. Read the draft's key lines aloud. These tools prepare review material only; the official Ontario form still has to be completed and served.",
      inputSchema: z.object({
        action: action.optional(), eventId: z.string().max(70).optional(), propertyId: z.uuid().optional(),
        landlord: z.string().min(1).max(90).optional(), tenant: z.string().min(1).max(90).optional(),
        postal: z.string().max(7).optional(), rentDay: z.number().int().min(1).max(28).optional(), termEnd: z.iso.date().optional(),
        periodStart: z.iso.date().optional().describe("N4: first day of the unpaid rent period."),
        periodEnd: z.iso.date().optional().describe("N4: last day of the unpaid rent period."),
        paidCad: z.number().min(0).max(100000).optional().describe("N4: rent already paid for that period, in CAD."),
        deliveryDate: z.iso.date().optional().describe("N4: planned hand-delivery date, today or later."),
        terminationDate: z.iso.date().optional().describe("N4: termination date, at least 14 days after hand delivery. Defaults to 14 days after."),
        confirmedArrears: z.boolean().optional().describe("N4: true only after the landlord confirms the overdue balance from their ledger."),
      }).strict(),
      annotations: readOnly,
    }, safeHandler(async (query) => {
      const result = await prepareDocument(query);
      const lines = result.draft ? result.draft.sections.flatMap((section) => section.lines.map((line) => {
        const [label, ...rest] = line.split("  ");
        return rest.length ? { title: rest.join(" "), subtitle: label } : { title: line, subtitle: section.heading };
      })) : [];
      return textResult(result, [
        turnoverWidget({ title: result.draft ? result.draft.title : result.title, source: `Turnover · ${result.draft ? "Draft ready for review" : "Needs details"}`,
          detail: `${result.property} · ${result.event.date}. ${result.nextStep}`,
          metrics: [{ label: "Rent", value: money(result.rentCents) },
            ...(result.draft?.action === "n4" ? [{ label: "Owing", value: money(result.draft.fields.rentCents - (result.draft.fields.paidCents ?? 0)), tone: "bad" }] : []),
            ...(result.missing.length ? [{ label: "Still needed", value: String(result.missing.length) }] : [])],
          rows: lines,
          note: result.missing.length ? `Still needed: ${result.missing.map((key) => fieldNames[key] ?? key).join(", ")}.` : result.draft?.officialUrl ? "Transfer to the official Ontario form before use." : "",
          url: result.dashboardUrl, linkLabel: "Open in Turnover",
        }),
      ]);
    }));
  }
  return server;
}
