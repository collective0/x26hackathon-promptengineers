import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createToolServer } from "../../../integrations/voiceos/connector.mjs";
import { getSamplePortfolio } from "../fixtures/properties.ts";
import { generateBudgetPlan } from "../planning/budget-plan.ts";
import { findRentalMarket } from "../discovery/rentals.ts";
import { allowedVoiceOrigin, readVoiceWorkspace, workspaceStorageReady } from "./workspace.ts";
import { workspaceTools } from "./workspace-tools.ts";

const headers = { "Cache-Control": "private, no-store" };

function rpcError(status: number, message: string) {
  return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message } }, { status, headers });
}

export async function serveVoiceTools(request: Request, privateWorkspace = false) {
  const base = allowedVoiceOrigin(request);
  if (!base) return rpcError(403, "Use the Turnover deployment URL or your local server.");
  if (privateWorkspace && !workspaceStorageReady()) return rpcError(503, "Connect private workspace storage to Turnover.");
  let workspace;
  try {
    workspace = privateWorkspace ? await readVoiceWorkspace(request.headers.get("authorization")) : null;
  } catch {
    return rpcError(503, "The Turnover workspace could not be read. Please retry.");
  }
  if (privateWorkspace && !workspace) return rpcError(401, "Use the Authorization header from Connect VoiceOS in your Turnover CRM.");
  const server = createToolServer(base, workspace ? workspaceTools(base, workspace) : {
    listProperties: getSamplePortfolio, planImprovements: generateBudgetPlan, findRentals: findRentalMarket,
  });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 16384,
  });
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    response.headers.set("Cache-Control", headers["Cache-Control"]);
    return response;
  } finally { await server.close(); }
}

export function rejectVoiceStream(request: Request) {
  if (!allowedVoiceOrigin(request)) return rpcError(403, "Use the Turnover deployment URL or your local server.");
  return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
}
