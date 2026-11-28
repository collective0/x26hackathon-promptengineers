import { readJsonBody } from "../../../lib/http/json-body.ts";
import { ValidationError } from "../../../lib/planning/budget-plan.ts";
import { answerPropertyQuestion } from "../../../lib/voice/property-question.ts";
import { SpeechServiceError, transcribeQuestion } from "../../../lib/voice/transcribe.ts";
import { parsePortfolio } from "../../../lib/planning/portfolio.ts";
import { answerDiscoveryQuestion } from "../../../lib/discovery/rentals.ts";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "audio/wav") {
      const transcript = await transcribeQuestion(request);
      if (new URL(request.url).searchParams.get("mode") === "transcribe") return Response.json({ ok: true, transcript }, { headers });
      return Response.json({ ok: true, data: await answerDiscoveryQuestion(transcript, []) ?? answerPropertyQuestion(transcript), transcript }, { headers });
    }
    const body = await readJsonBody(request, 96000);
    if (!body || typeof body !== "object" || !("question" in body) || typeof body.question !== "string" || !body.question.trim() || body.question.length > 500) {
      throw new ValidationError("Enter a question between 1 and 500 characters.");
    }
    const entries = parsePortfolio("portfolio" in body ? body.portfolio : undefined);
    const propertyId = "propertyId" in body && typeof body.propertyId === "string" ? body.propertyId : undefined;
    const selected = entries.find((entry) => entry.id === propertyId);
    const nearby = selected ? [selected, ...entries.filter((entry) => entry.id !== selected.id)] : entries;
    const savedOnly = "portfolioMode" in body && body.portfolioMode === "saved";
    return Response.json({ ok: true, data: await answerDiscoveryQuestion(body.question, nearby)
      ?? answerPropertyQuestion(body.question, entries, { propertyId, savedOnly }) }, { headers });
  } catch (error) {
    if (error instanceof SpeechServiceError) {
      return Response.json({ ok: false, error: { code: error.status === 503 ? "NOT_CONFIGURED" : "UPSTREAM_ERROR", message: error.message } },
        { status: error.status, headers });
    }
    const invalid = error instanceof ValidationError;
    return Response.json({ ok: false, error: { code: invalid ? "VALIDATION_ERROR" : "INTERNAL_ERROR", message: invalid ? error.message : "Your question could not be processed." } },
      { status: invalid ? 400 : 500, headers });
  }
}
