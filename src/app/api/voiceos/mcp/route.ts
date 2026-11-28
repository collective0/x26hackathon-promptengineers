import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createToolServer } from "../../../../../integrations/voiceos/connector.mjs";
import { getSamplePortfolio } from "../../../../lib/fixtures/properties.ts";
import { generateBudgetPlan } from "../../../../lib/planning/budget-plan.ts";
import { findRentalMarket } from "../../../../lib/discovery/rentals.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function allowedOrigin(request: Request) {
  const host = request.headers.get("host")?.toLowerCase();
  if (!host) return null;
  const deploymentHosts = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL];
  const local = /^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(host);
  const httpsOrigin = `https://${host}`;
  let base: string;
  if (httpsOrigin === process.env.TURNOVER_PUBLIC_ORIGIN || (process.env.VERCEL === "1" && deploymentHosts.includes(host))) {
    base = httpsOrigin;
  } else if (local && process.env.VERCEL !== "1") {
    try { base = new URL(`http://${host}`).origin; } catch { return null; }
  } else {
    return null;
  }
  const origin = request.headers.get("origin");
  return origin === null || origin === base ? base : null;
}

function forbidden() {
  return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: "Use the Turnover deployment URL or the address of your local server." } },
    { status: 403, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const base = allowedOrigin(request);
  if (!base) return forbidden();
  const server = createToolServer(base, { listProperties: getSamplePortfolio, planImprovements: generateBudgetPlan, findRentals: findRentalMarket });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 16384,
  });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    response.headers.set("Cache-Control", "no-store");
    return response;
  } finally {
    await server.close();
  }
}

// Each POST is independent. There is no event stream to open or session to delete.
export function GET(request: Request) {
  if (!allowedOrigin(request)) return forbidden();
  return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
}

export const DELETE = GET;
