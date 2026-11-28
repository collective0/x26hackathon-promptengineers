import { readJsonBody } from "../../../lib/http/json-body.ts";
import { ValidationError } from "../../../lib/planning/budget-plan.ts";
import { answerPropertyQuestion } from "../../../lib/voice/property-question.ts";
import { SpeechServiceError, transcribeQuestion } from "../../../lib/voice/transcribe.ts";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "audio/wav") {
      const transcript = await transcribeQuestion(request);
      return Response.json({ ok: true, data: answerPropertyQuestion(transcript), transcript }, { headers });
    }
    const body = await readJsonBody(request);
    if (!body || typeof body !== "object" || !("question" in body) || typeof body.question !== "string" || !body.question.trim() || body.question.length > 500) {
      throw new ValidationError("Enter a question between 1 and 500 characters.");
    }
    return Response.json({ ok: true, data: answerPropertyQuestion(body.question) }, { headers });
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
