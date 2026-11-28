import manifest from "./voiceos.integration.json" with { type: "json" };
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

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

export function createToolServer(base, { listProperties, planImprovements, findRentals }) {
  const server = new McpServer({ name: "turnover", version: manifest.version });
  const safeHandler = (handler) => async (args) => {
    try { return await handler(args); }
    catch (error) { return { isError: true, content: [{ type: "text", text: error instanceof Error ? error.message : "The request failed. Please retry." }] }; }
  };
  const definition = (name) => manifest.tools.find((tool) => tool.name === name);
  server.registerTool("list_properties", {
    title: definition("list_properties").title, description: definition("list_properties").description,
    inputSchema: z.object({}).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, safeHandler(async () => {
    const data = await listProperties();
    return textResult({ ...data, notice: "Fictional sample data, not live property listings." }, [
      { type: "header", title: "Turnover sample portfolio", trailing: "Fictional data" },
      { type: "list", rows: data.properties.slice(0, 6).map((item) => ({ title: item.name.slice(0, 60), subtitle: `ID: ${item.id}`.slice(0, 72), trailing: `${money(item.estimatedMonthlyRent.lowCents)}/mo` })) },
    ]);
  }));
  server.registerTool("plan_improvements", {
    title: definition("plan_improvements").title, description: definition("plan_improvements").description,
    inputSchema: z.object({
      budgetCad: z.number().min(0.01).max(1000000).refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Use at most two decimal places.").describe(definition("plan_improvements").inputSchema.properties.budgetCad.description),
      propertyIds: z.array(z.string()).min(1).max(20).optional().describe(definition("plan_improvements").inputSchema.properties.propertyIds.description),
      objective: z.enum(["highest-roi", "annual-income"]).optional().describe(definition("plan_improvements").inputSchema.properties.objective.description),
    }).strict(),
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, safeHandler(async ({ budgetCad, propertyIds, objective = "highest-roi" }) => {
    const ids = propertyIds ?? (await listProperties()).properties.map((item) => item.id);
    const request = { budgetCents: Math.round(budgetCad * 100), propertyIds: ids, objective };
    const plan = await planImprovements(request);
    const dashboard = new URL("/dashboard", base);
    dashboard.searchParams.set("budgetCents", String(request.budgetCents));
    dashboard.searchParams.set("propertyIds", ids.join(","));
    dashboard.searchParams.set("objective", plan.objective);
    const primaryStat = plan.objective === "highest-roi"
      ? { label: "Est. annual return", value: plan.estimatedAnnualReturnPercent ? `${plan.estimatedAnnualReturnPercent.low}–${plan.estimatedAnnualReturnPercent.high}%` : "N/A" }
      : { label: "Annual gain, low est.", value: money(plan.estimatedAnnualNetIncomeIncrease.lowCents) };
    return textResult({ ...plan, dashboardUrl: dashboard.href, notice: "Fictional, read-only estimate. Open dashboardUrl to view this plan." }, [
      { type: "header", title: "Turnover improvement plan", trailing: "Sample estimate" },
      { type: "stats", items: [primaryStat, { label: "Allocated", value: money(plan.totalCostCents) }, { label: "Remaining", value: money(plan.unallocatedCents) }] },
      { type: "list", rows: plan.recommendations.length ? plan.recommendations.slice(0, 6).map((item) => ({ title: item.title.slice(0, 60), subtitle: item.propertyName.slice(0, 72), trailing: money(item.costs.totalCents) })) : [{ title: "No eligible upgrade fits", subtitle: "Budget remains unallocated" }] },
    ]);
  }));
  const rentalTool = definition("find_rentals");
  server.registerTool("find_rentals", {
    title: rentalTool.title, description: rentalTool.description,
    inputSchema: z.object({
      city: z.enum(rentalTool.inputSchema.properties.city.enum).describe(rentalTool.inputSchema.properties.city.description),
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
    return textResult({ ...result, dashboardUrl: dashboard.href }, [
      { type: "header", title: `${result.query.city} rental market`, trailing: result.benchmark?.quarter ?? "Rent data unavailable" },
      { type: "stats", items: [
        { label: "Asking rent / mo", value: result.benchmark ? money(result.benchmark.monthlyCents) : "Unavailable" },
        { label: "Maintenance / mo", value: result.monthlyMaintenanceCents === null ? "Unavailable" : money(result.monthlyMaintenanceCents) },
      ] },
      { type: "list", rows: rows.length ? rows : [{ title: "Open the results for current listing searches" }] },
    ]);
  }));
  return server;
}
