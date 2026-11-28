import type { NextRequest } from "next/server";
import { TOOL_NAMES, callTool, listTools } from "@/lib/mcp/tools";

/**
 * Streamable-HTTP MCP endpoint for VoiceOS (or any other MCP client).
 *
 * JSON-RPC 2.0 over a single POST, written by hand so the app takes on no
 * dependency. Everything it answers is computed in memory by
 * `src/lib/mcp/tools.ts`, so a call returns in milliseconds and this file
 * stays pure transport: parse, dispatch, serialise.
 *
 * Register it in VoiceOS either as this URL, or locally as
 * `npx -y mcp-remote <this URL>`.
 */

/** The version of the spec this server implements. */
const PROTOCOL_VERSION = "2025-06-18";

/** Older revisions we can still speak, so an older client is not turned away. */
const SUPPORTED_PROTOCOLS = [PROTOCOL_VERSION, "2025-03-26", "2024-11-05"];

const SERVER_INFO = { name: "turnover", version: "1.0.0" } as const;

/** A desktop client may preflight, and it has no browser origin to match. */
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id",
  "Access-Control-Expose-Headers": "mcp-protocol-version, mcp-session-id",
  "Access-Control-Max-Age": "86400",
};

const JSON_HEADERS: Record<string, string> = {
  "content-type": "application/json",
  "cache-control": "no-store",
  "mcp-protocol-version": PROTOCOL_VERSION,
  ...CORS_HEADERS,
};

type Id = string | number | null;

type JsonRpcResponse =
  | { jsonrpc: "2.0"; id: Id; result: unknown }
  | { jsonrpc: "2.0"; id: Id; error: { code: number; message: string; data?: unknown } };

const ok = (id: Id, result: unknown): JsonRpcResponse => ({ jsonrpc: "2.0", id, result });

const fail = (id: Id, code: number, message: string, data?: unknown): JsonRpcResponse => ({
  jsonrpc: "2.0",
  id,
  error: data === undefined ? { code, message } : { code, message, data },
});

const send = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });

/**
 * The absolute origin this request arrived on, so every tool result can carry
 * a link that works from the machine VoiceOS runs on. Proxy headers win,
 * because a deployment sits behind one.
 */
function requestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = forwardedHost ?? req.headers.get("host");
  if (host) {
    const proto =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ??
      (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ? "http" : "https");
    return `${proto}://${host}`;
  }
  try {
    return new URL(req.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A JSON-RPC id, or null when the message does not carry a usable one. */
function messageId(message: unknown): Id {
  if (!isRecord(message)) return null;
  const id = message.id;
  return typeof id === "string" || typeof id === "number" ? id : null;
}

/**
 * Handles one JSON-RPC message. Returns null for a notification, which gets
 * no response body at all.
 */
function handleMessage(message: unknown, origin: string): JsonRpcResponse | null {
  if (!isRecord(message)) {
    return fail(null, -32600, "Invalid Request: each message must be a JSON object.");
  }

  const id = messageId(message);
  const isNotification = message.id === undefined || message.id === null;

  if (message.jsonrpc !== undefined && message.jsonrpc !== "2.0") {
    return isNotification ? null : fail(id, -32600, 'Invalid Request: "jsonrpc" must be "2.0".');
  }

  const method = message.method;
  if (typeof method !== "string" || !method) {
    return isNotification ? null : fail(id, -32600, 'Invalid Request: "method" must be a string.');
  }

  if (message.params !== undefined && message.params !== null && !isRecord(message.params)) {
    return isNotification ? null : fail(id, -32602, 'Invalid params: "params" must be an object.');
  }
  const params = (message.params ?? {}) as Record<string, unknown>;

  // Notifications get a 202 and no body, whatever they are called.
  if (method.startsWith("notifications/") || isNotification) {
    return null;
  }

  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      const protocolVersion =
        typeof asked === "string" && SUPPORTED_PROTOCOLS.includes(asked) ? asked : PROTOCOL_VERSION;
      return ok(id, {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    }

    case "ping":
      return ok(id, {});

    case "tools/list":
      return ok(id, { tools: listTools() });

    case "tools/call": {
      const outcome = callTool(params.name, params.arguments, { origin });
      if (!outcome.ok) {
        if (outcome.error.kind === "invalid_params") {
          return fail(id, -32602, outcome.error.message);
        }
        // A tool that ran and could not answer reports back through the result,
        // so the agent can read the reason out and try again.
        return ok(id, {
          content: [{ type: "text", text: JSON.stringify({ error: outcome.error.message }) }],
          isError: true,
        });
      }
      return ok(id, {
        content: [{ type: "text", text: JSON.stringify(outcome.value) }],
      });
    }

    default:
      return fail(
        id,
        -32601,
        `Method not found: ${method}. This server implements initialize, notifications/initialized, tools/list, tools/call and ping.`,
      );
  }
}

export async function POST(req: NextRequest) {
  const origin = requestOrigin(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return send(fail(null, -32700, "Parse error: the request body is not valid JSON."), 400);
  }

  try {
    if (Array.isArray(body)) {
      if (body.length === 0) {
        return send(fail(null, -32600, "Invalid Request: the batch is empty."), 400);
      }
      const responses = body
        .map((message) => handleMessage(message, origin))
        .filter((r): r is JsonRpcResponse => r !== null);
      // A batch of nothing but notifications is acknowledged with no body.
      if (responses.length === 0) return new Response(null, { status: 202, headers: CORS_HEADERS });
      return send(responses);
    }

    const response = handleMessage(body, origin);
    if (response === null) return new Response(null, { status: 202, headers: CORS_HEADERS });
    return send(response);
  } catch (err) {
    return send(
      fail(messageId(body), -32603, `Internal error: ${err instanceof Error ? err.message : String(err)}`),
      500,
    );
  }
}

/** Some clients probe with GET before they POST. Say plainly what to do. */
export function GET() {
  return new Response(
    JSON.stringify({
      error: "Method Not Allowed",
      message:
        "This is a Streamable-HTTP MCP endpoint. Send JSON-RPC 2.0 requests by POST, or register the URL in an MCP client such as VoiceOS.",
      server: SERVER_INFO,
      protocolVersion: PROTOCOL_VERSION,
      tools: TOOL_NAMES,
    }),
    { status: 405, headers: { ...JSON_HEADERS, allow: "POST, OPTIONS" } },
  );
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
