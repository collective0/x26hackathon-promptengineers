import { rejectVoiceStream, serveVoiceTools } from "../../../../../lib/voice/serve-tools.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request) { return serveVoiceTools(request, true); }
export const GET = rejectVoiceStream;
export const DELETE = rejectVoiceStream;
