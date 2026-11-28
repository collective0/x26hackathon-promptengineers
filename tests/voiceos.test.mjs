import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createTurnoverServer, validateBaseUrl } from "../integrations/voiceos/connector.mjs";

test("connector rejects destinations outside its declared local permissions", () => {
  for (const url of ["https://example.com", "http://127.0.0.1.evil.test", "file:///tmp/x", "http://user:pass@localhost", "http://localhost/api", "http://localhost?token=secret"]) {
    assert.throws(() => validateBaseUrl(url));
  }
  assert.equal(validateBaseUrl("http://127.0.0.1:3016"), "http://127.0.0.1:3016");
});

test("MCP calls report API outages, non-JSON and incompatible data instead of fabricating estimates", async (context) => {
  const server = await createTurnoverServer("http://127.0.0.1:3016");
  const client = new Client({ name: "error-test", version: "0.1.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  try {
    for (const handler of [
      async () => { throw new Error("offline"); },
      async () => new Response("<html>not the API</html>"),
      async () => Response.json({ ok: false }, { status: 503 }),
      async () => Response.json({ ok: true, data: {} }),
    ]) {
      const mock = context.mock.method(globalThis, "fetch", handler);
      const result = await client.callTool({ name: "list_properties", arguments: {} });
      assert.equal(result.isError, true);
      assert.ok(result.content.some((item) => item.type === "text"));
      assert.ok(!result.content.some((item) => item.text?.includes("_voiceos_glance")));
      mock.mock.restore();
    }
    const mock = context.mock.method(globalThis, "fetch", async () => { throw new Error("must not fetch for invalid arguments"); });
    const invalid = await client.callTool({ name: "plan_improvements", arguments: { budgetCad: 10.123 } });
    assert.equal(invalid.isError, true);
    assert.equal(mock.mock.callCount(), 0);
  } finally { await client.close(); await server.close(); }
});
