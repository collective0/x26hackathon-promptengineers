import { leaseTemplateUrl } from "../../../../lib/calendar/drafts.ts";
import { readBodyBytes } from "../../../../lib/http/json-body.ts";

export async function GET() {
  try {
    const template = await fetch(leaseTemplateUrl, { redirect: "error", signal: AbortSignal.timeout(12000), next: { revalidate: 86400 } });
    if (!template.ok) throw new Error("Ontario lease template unavailable");
    const bytes = await readBodyBytes(template, 3500000);
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("Invalid Ontario lease template");
    return new Response(bytes, { headers: { "Content-Type": "application/pdf", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return Response.json({ ok: false, error: { message: "The official lease template is unavailable. Use the worksheet and open the Ontario form from its source." } }, { status: 502 });
  }
}
