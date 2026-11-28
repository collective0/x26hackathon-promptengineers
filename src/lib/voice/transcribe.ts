import { readBodyBytes } from "../http/json-body.ts";
import { ValidationError } from "../planning/budget-plan.ts";
import { MAX_QUESTION_BYTES, PCM_HEADER_BYTES, QUESTION_SAMPLE_RATE } from "./wav.ts";

export class SpeechServiceError extends Error {
  readonly status: 429 | 502 | 503;

  constructor(message: string, status: 429 | 502 | 503) {
    super(message);
    this.status = status;
  }
}

function whisperPort() {
  const port = process.env.TURNOVER_WHISPER_PORT;
  return port && /^\d{1,5}$/.test(port) && Number(port) > 0 && Number(port) <= 65535 ? port : null;
}

export function canTranscribeOnServer() {
  return whisperPort() !== null;
}

function validateWav(bytes: Uint8Array) {
  const pcm = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sampleBytes = bytes.byteLength - PCM_HEADER_BYTES;
  if (sampleBytes < QUESTION_SAMPLE_RATE / 2 || sampleBytes % 2 !== 0
    || pcm.getUint32(0) !== 0x52494646 || pcm.getUint32(4, true) !== bytes.byteLength - 8
    || pcm.getUint32(8) !== 0x57415645 || pcm.getUint32(12) !== 0x666d7420
    || pcm.getUint32(16, true) !== 16 || pcm.getUint16(20, true) !== 1 || pcm.getUint16(22, true) !== 1
    || pcm.getUint32(24, true) !== QUESTION_SAMPLE_RATE || pcm.getUint32(28, true) !== QUESTION_SAMPLE_RATE * 2
    || pcm.getUint16(32, true) !== 2 || pcm.getUint16(34, true) !== 16
    || pcm.getUint32(36) !== 0x64617461 || pcm.getUint32(40, true) !== sampleBytes) {
    throw new ValidationError("Record a short question and tap the sphere when you finish speaking.");
  }
  for (let offset = PCM_HEADER_BYTES; offset < bytes.byteLength; offset += 2) {
    if (Math.abs(pcm.getInt16(offset, true)) > 100) return;
  }
  throw new ValidationError("I didn’t hear a question. Tap the sphere to try again.");
}

let transcribing = false;

export async function transcribeQuestion(request: Request) {
  const port = whisperPort();
  if (!port) throw new SpeechServiceError("Demo server transcription is unavailable. You can type your question.", 503);
  const bytes = await readBodyBytes(request, MAX_QUESTION_BYTES);
  validateWav(bytes);
  if (transcribing) throw new SpeechServiceError("Another voice request is running. Try again in a moment.", 429);
  const form = new FormData();
  form.set("file", new Blob([bytes], { type: "audio/wav" }), "question.wav");
  form.set("response_format", "json");
  form.set("temperature_inc", "0");
  let transcript: string;
  transcribing = true;
  try {
    const response = await fetch(`http://127.0.0.1:${port}/inference`, {
      method: "POST", body: form, redirect: "error", signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error("Speech server request failed");
    const result: { text?: unknown } = await response.json();
    transcript = typeof result.text === "string" ? result.text.trim() : "";
  } catch {
    throw new SpeechServiceError("The demo server couldn’t transcribe that. Try again or type your question.", 502);
  } finally {
    transcribing = false;
  }
  if (!transcript || /^\[[^\]]*\]$/.test(transcript) || transcript.length > 500) {
    throw new ValidationError("I didn’t catch a complete question. Tap the sphere to try again.");
  }
  return transcript;
}
