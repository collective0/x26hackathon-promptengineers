import { NextResponse, type NextRequest } from "next/server";
import { readJsonBody } from "../../../../lib/http/json-body.ts";
import { ValidationError } from "../../../../lib/planning/budget-plan.ts";
import {
  allowedVoiceOrigin, pairWorkspace, readOwnedWorkspace, removeOwnedWorkspace, syncOwnedWorkspace,
  workspaceBodyLimit, workspaceCookie, workspaceStorageReady, workspaceUpdateSchema, WorkspaceConflictError,
} from "../../../../lib/voice/workspace.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const json = (value: unknown, status = 200) => NextResponse.json(value, { headers, status });
const unavailable = () => json({ ok: false, error: "Private workspace storage is not connected to this deployment." }, 503);
const forbidden = () => json({ ok: false, error: "Use the VoiceOS connection page in your Turnover CRM." }, 403);
const notPaired = () => json({ ok: false, error: "Connect VoiceOS in this browser first." }, 401);

function errorResponse(error: unknown) {
  if (error instanceof ValidationError) return json({ ok: false, error: error.message }, 400);
  if (error instanceof WorkspaceConflictError) return json({ ok: false, error: error.message }, 409);
  return json({ ok: false, error: "The private workspace is unavailable. Try again in a moment." }, 503);
}

function sameOriginWrite(request: NextRequest) {
  const origin = request.headers.get("origin");
  return origin && origin === allowedVoiceOrigin(request) ? origin : null;
}

async function readUpdate(request: NextRequest) {
  const result = workspaceUpdateSchema.safeParse(await readJsonBody(request, workspaceBodyLimit));
  if (!result.success) throw new ValidationError("Check the saved properties and calendar events before syncing.");
  return result.data;
}

export async function GET(request: NextRequest) {
  if (!allowedVoiceOrigin(request)) return forbidden();
  if (!workspaceStorageReady()) return unavailable();
  try {
    const current = await readOwnedWorkspace(request.cookies.get(workspaceCookie)?.value);
    return json({ ok: true, connected: Boolean(current), updatedAt: current?.value.updatedAt,
      properties: current?.value.portfolio.length, events: current?.value.calendar.events.length });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest) {
  const origin = sameOriginWrite(request);
  if (!origin) return forbidden();
  if (!workspaceStorageReady()) return unavailable();
  try {
    const data = await readUpdate(request);
    const { owner, token } = await pairWorkspace(request.cookies.get(workspaceCookie)?.value, data);
    const response = json({ ok: true, token, url: `${origin}/api/voiceos/workspace/mcp` });
    response.cookies.set(workspaceCookie, owner, { httpOnly: true, sameSite: "strict",
      secure: origin.startsWith("https:"), path: "/api/voiceos/workspace", maxAge: 60 * 60 * 24 * 365 });
    return response;
  } catch (error) { return errorResponse(error); }
}

export async function PUT(request: NextRequest) {
  if (!sameOriginWrite(request)) return forbidden();
  if (!workspaceStorageReady()) return unavailable();
  const owner = request.cookies.get(workspaceCookie)?.value;
  if (!owner) return notPaired();
  try {
    const updated = await syncOwnedWorkspace(owner, await readUpdate(request));
    return updated ? json({ ok: true, updatedAt: updated.updatedAt }) : notPaired();
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: NextRequest) {
  if (!sameOriginWrite(request)) return forbidden();
  if (!workspaceStorageReady()) return unavailable();
  try {
    await removeOwnedWorkspace(request.cookies.get(workspaceCookie)?.value);
    const response = json({ ok: true });
    response.cookies.set(workspaceCookie, "", { httpOnly: true, sameSite: "strict",
      secure: request.url.startsWith("https:"), path: "/api/voiceos/workspace", maxAge: 0 });
    return response;
  } catch (error) { return errorResponse(error); }
}
