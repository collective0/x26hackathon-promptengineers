import assert from "node:assert/strict";
import test from "node:test";
import { answerPropertyQuestion } from "../src/lib/voice/property-question.ts";
import { POST } from "../src/app/api/voice/route.ts";
import { GET as streamRequest, POST as mcpRequest } from "../src/app/api/voiceos/mcp/route.ts";
import { encodeQuestionWav, MAX_QUESTION_BYTES } from "../src/lib/voice/wav.ts";

test("spoken and typed budgets reproduce the upgrade, property, ROI and remaining cash", () => {
  for (const amount of ["$10,000", "10k", "ten thousand dollars", "ten grand"]) {
    const answer = answerPropertyQuestion(`I have ${amount}. Which one of my properties has the best ROI and how much cash would be left?`);
    assert.match(answer.text, /Seal windows and doors at Maple Duplex/);
    assert.match(answer.text, /\$600 in labor/);
    assert.match(answer.text, /keep \$8,550/);
    assert.match(answer.text, /24.83% to 41.38%/);
    const link = new URL(answer.dashboardPath, "http://localhost");
    assert.equal(link.searchParams.get("budgetCents"), "1000000");
    assert.equal(link.searchParams.get("objective"), "highest-roi");
  }
});

test("selection, alternatives, empty budgets and unclear speech get usable replies", () => {
  assert.match(answerPropertyQuestion("Best upgrade for Riverside with five thousand dollars?").text, /at Riverside Condo/);
  assert.match(answerPropertyQuestion("What upgrade adds the most annual net income for $10,000?").text, /keep \$700/);
  assert.match(answerPropertyQuestion("Improve Garden Suite with $10k").text, /permission/);
  assert.match(answerPropertyQuestion("Plan improvements with $1").text, /whole budget/);
  for (const q of ["What has the best ROI?", "Invest minus ten thousand", "Invest $3,000 or five thousand", "Invest $200 or $500"]) {
    assert.equal(answerPropertyQuestion(q).dashboardPath, null);
  }
});

test("phone API accepts a transcript and rejects missing or oversized questions", async () => {
  const post = (payload) => POST(new Request("http://localhost/api/voice", { method: "POST", body: JSON.stringify(payload) }));
  const result = await (await post({ question: "Best ROI for $10k?" })).json();
  assert.ok(result.ok && result.data.dashboardPath);
  for (const question of [null, " ", "a".repeat(501)]) assert.equal((await post({ question })).status, 400);
});

test("the phone API transcribes bounded WAV clips and answers with the existing planner", async (context) => {
  context.mock.property(process, "env", { ...process.env, TURNOVER_WHISPER_PORT: "3017" });
  const whisper = context.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "http://127.0.0.1:3017/inference");
    assert.equal(init.body.get("file").type, "audio/wav");
    return Response.json({ text: "Which upgrade has the best ROI for ten thousand dollars?" });
  });
  const post = (body) => POST(new Request("http://localhost/api/voice", {
    method: "POST", headers: { "Content-Type": "audio/wav" }, body,
  }));
  assert.equal((await post(new ArrayBuffer(MAX_QUESTION_BYTES + 1))).status, 400);
  assert.equal((await post(encodeQuestionWav(new Float32Array(16000)))).status, 400);
  assert.equal((await post(new ArrayBuffer(20000))).status, 400);
  assert.equal(whisper.mock.callCount(), 0);
  const samples = new Float32Array(16000);
  samples[160] = 0.3;
  const response = await post(encodeQuestionWav(samples));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.match(body.transcript, /ten thousand dollars/);
  assert.match(body.data.text, /keep \$8,550/);
  assert.equal(whisper.mock.callCount(), 1);
});

test("the desktop connector accepts local clients and rejects untrusted origins", async () => {
  const url = "http://127.0.0.1:3000/api/voiceos/mcp";
  const request = (host, origin) => new Request(url, { headers: { host, ...(origin && { origin }) } });
  assert.equal(streamRequest(request("127.0.0.1:3000")).status, 405);
  assert.equal(streamRequest(request("127.0.0.1:3000", "http://127.0.0.1:3000")).headers.get("allow"), "POST");
  assert.equal((await mcpRequest(request("example.org"))).status, 403);
  assert.equal((await mcpRequest(request("127.0.0.1:3000", "https://example.org"))).status, 403);
});

test("a hosted connector uses the configured HTTPS deployment as its dashboard origin", async (context) => {
  const base = "https://turnover-demo.vercel.app";
  context.mock.property(process, "env", { ...process.env, VERCEL_PROJECT_PRODUCTION_URL: new URL(base).host, VERCEL: "1" });
  const request = (host, origin = base) => new Request(`${base}/api/voiceos/mcp`, {
    method: "POST",
    headers: { host, origin, "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-11-25" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "plan_improvements", arguments: { budgetCad: 10000 } } }),
  });
  const response = await mcpRequest(request(new URL(base).host));
  assert.equal(response.status, 200);
  const body = await response.json();
  const { dashboardUrl } = JSON.parse(body.result.content[0].text);
  assert.equal(new URL(dashboardUrl).origin, base);
  assert.equal((await mcpRequest(request("127.0.0.1:3000", "http://127.0.0.1:3000"))).status, 403);
  assert.equal((await mcpRequest(request(new URL(base).host, "https://untrusted.example"))).status, 403);
});
