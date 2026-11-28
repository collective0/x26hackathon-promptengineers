import { ValidationError } from "../planning/budget-plan.ts";

export async function readBodyBytes(request: { body: ReadableStream<Uint8Array> | null }, maxBytes: number) {
  if (!request.body) throw new ValidationError("The request body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ValidationError(`Request body must be at most ${Math.ceil(maxBytes / 1024)} KB.`);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

export async function readJsonBody(request: Request, maxBytes = 16384): Promise<unknown> {
  const bytes = await readBodyBytes(request, maxBytes);
  try { return JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw new ValidationError("Request body must contain valid JSON."); }
}
